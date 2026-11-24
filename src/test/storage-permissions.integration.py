"""Signed-in storage regression check against the running app.

Run with a managed session file and temporary image/video fixtures:
python3 src/test/storage-permissions.integration.py --session-file PATH --photo PATH --video PATH
Credentials stay inside the app origin and are never printed.
"""
import argparse
import asyncio
import base64
import json
from pathlib import Path
from playwright.async_api import async_playwright


async def check(args):
    session = json.loads(Path(args.session_file).read_text())
    files = [
        {"name": "photo.png", "type": "image/png", "bytes": base64.b64encode(Path(args.photo).read_bytes()).decode()},
        {"name": "video.mp4", "type": "video/mp4", "bytes": base64.b64encode(Path(args.video).read_bytes()).decode()},
    ]
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1280, "height": 1800})
        page = await context.new_page()
        await page.goto("http://localhost:8080")
        await page.evaluate("([k,v]) => localStorage.setItem(k,v)", [session["storage_key"], json.dumps(session["session"])])
        await page.goto("http://localhost:8080/account")
        result = await page.evaluate("""async (files) => {
          const {supabase} = await import('/src/integrations/supabase/client.ts');
          const {data, error} = await supabase.auth.getUser();
          if (error || !data.user) throw new Error('A verified signed-in session is required');
          const paths = [];
          const check = (ok, message) => { if (!ok) throw new Error(message); };
          try {
            for (const file of files) {
              const folder = data.user.id;
              const filename = crypto.randomUUID() + '-' + file.name;
              const path = folder + '/' + filename;
              const blob = new Blob([Uint8Array.from(atob(file.bytes), c => c.charCodeAt(0))], {type:file.type});
              const upload = await supabase.storage.from('media').upload(path, blob, {contentType:file.type});
              check(!upload.error && upload.data?.path === path, 'Own-folder upload failed: ' + (upload.error?.message ?? 'missing file'));
              paths.push(path);
              const listing = await supabase.storage.from('media').list(folder, {search:filename});
              check(!listing.error && listing.data?.some(row => row.name === filename), 'Uploaded file did not read back');
              const signed = await supabase.storage.from('media').createSignedUrl(path, 60);
              check(!signed.error && signed.data?.signedUrl, 'Uploaded preview could not be signed');
              const element = document.createElement(file.type.startsWith('video/') ? 'video' : 'img');
              element.setAttribute('aria-label', file.name);
              element.className = 'w-full max-w-md aspect-video object-contain bg-muted';
              document.querySelector('main').appendChild(element);
              await new Promise((resolve, reject) => {
                const timer = setTimeout(() => reject(new Error('Preview timed out')), 15000);
                element.addEventListener(file.type.startsWith('video/') ? 'loadedmetadata' : 'load', () => {clearTimeout(timer); resolve();}, {once:true});
                element.addEventListener('error', () => {clearTimeout(timer); reject(new Error('Preview failed'));}, {once:true});
                element.src = signed.data.signedUrl;
              });
              check(file.type.startsWith('video/') ? element.duration > 0 && element.duration <= 15 : element.naturalWidth > 0, 'Preview is blank or video is over 15 seconds');
              const foreignPath = '00000000-0000-0000-0000-000000000000/' + filename;
              const denied = await supabase.storage.from('media').upload(foreignPath, blob, {contentType:file.type});
              if (!denied.error) { await supabase.storage.from('media').remove([foreignPath]); throw new Error('Another owner folder accepted an upload'); }
            }
            const privateFields = await supabase.from('businesses').select('contact_phone,website').limit(1);
            check(!!privateFields.error, 'Private business fields became accessible');
            return {photoUpload:true, videoUpload:true, previews:true, foreignOwnerDenied:true, privateBusinessFieldsProtected:true};
          } finally {
            if (paths.length) {
              const cleanup = await supabase.storage.from('media').remove(paths);
              check(!cleanup.error, 'Test upload cleanup failed');
            }
          }
        }""", files)
        print(json.dumps(result))
        await page.get_by_label("photo.png", exact=True).screenshot(path="/tmp/browser/upload/photo-preview.png")
        await page.get_by_label("video.mp4", exact=True).screenshot(path="/tmp/browser/upload/video-preview.png")
        await browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--session-file", required=True)
    parser.add_argument("--photo", required=True)
    parser.add_argument("--video", required=True)
    asyncio.run(check(parser.parse_args()))
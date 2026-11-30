export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      bank_cards: {
        Row: {
          bank: string
          business_id: string | null
          card_type: string
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          network: string | null
          official_source_url: string | null
          points_earning_rate: string | null
          redemption_value_bdt: number | null
          reward_conditions: string
          reward_program: string | null
          slug: string
          sort_order: number
        }
        Insert: {
          bank: string
          business_id?: string | null
          card_type?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          network?: string | null
          official_source_url?: string | null
          points_earning_rate?: string | null
          redemption_value_bdt?: number | null
          reward_conditions?: string
          reward_program?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          bank?: string
          business_id?: string | null
          card_type?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          network?: string | null
          official_source_url?: string | null
          points_earning_rate?: string | null
          redemption_value_bdt?: number | null
          reward_conditions?: string
          reward_program?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "bank_cards_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      bd_places: {
        Row: {
          city: string
          id: string
          kind: string
          latitude: number
          longitude: number
          name: string
          sort_order: number
        }
        Insert: {
          city: string
          id?: string
          kind?: string
          latitude: number
          longitude: number
          name: string
          sort_order?: number
        }
        Update: {
          city?: string
          id?: string
          kind?: string
          latitude?: number
          longitude?: number
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      business_invitations: {
        Row: {
          accepted_at: string | null
          business_id: string
          created_at: string
          expires_at: string
          id: string
          invited_by: string
          invited_email: string
          role: Database["public"]["Enums"]["business_staff_role"]
          token_hash: string
        }
        Insert: {
          accepted_at?: string | null
          business_id: string
          created_at?: string
          expires_at?: string
          id?: string
          invited_by: string
          invited_email: string
          role: Database["public"]["Enums"]["business_staff_role"]
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          business_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          invited_by?: string
          invited_email?: string
          role?: Database["public"]["Enums"]["business_staff_role"]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_invitations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_locations: {
        Row: {
          address: string | null
          area: string | null
          business_id: string
          city: string | null
          created_at: string
          id: string
          is_active: boolean
          is_main: boolean
          label: string
          latitude: number | null
          longitude: number | null
        }
        Insert: {
          address?: string | null
          area?: string | null
          business_id: string
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_main?: boolean
          label?: string
          latitude?: number | null
          longitude?: number | null
        }
        Update: {
          address?: string | null
          area?: string | null
          business_id?: string
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_main?: boolean
          label?: string
          latitude?: number | null
          longitude?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "business_locations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_members: {
        Row: {
          business_id: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["business_staff_role"]
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["business_staff_role"]
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["business_staff_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_members_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          application_notes: string | null
          applied_at: string
          contact_phone: string | null
          created_at: string
          destination_id: string | null
          id: string
          kind: string
          legal_name: string | null
          logo_url: string | null
          name: string
          org_type: Database["public"]["Enums"]["organization_type"]
          owner_id: string | null
          registration_number: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          slug: string
          status: Database["public"]["Enums"]["organization_status"]
          tax_id: string | null
          verified: boolean
          website: string | null
        }
        Insert: {
          application_notes?: string | null
          applied_at?: string
          contact_phone?: string | null
          created_at?: string
          destination_id?: string | null
          id?: string
          kind?: string
          legal_name?: string | null
          logo_url?: string | null
          name: string
          org_type?: Database["public"]["Enums"]["organization_type"]
          owner_id?: string | null
          registration_number?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          slug: string
          status?: Database["public"]["Enums"]["organization_status"]
          tax_id?: string | null
          verified?: boolean
          website?: string | null
        }
        Update: {
          application_notes?: string | null
          applied_at?: string
          contact_phone?: string | null
          created_at?: string
          destination_id?: string | null
          id?: string
          kind?: string
          legal_name?: string | null
          logo_url?: string | null
          name?: string
          org_type?: Database["public"]["Enums"]["organization_type"]
          owner_id?: string | null
          registration_number?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["organization_status"]
          tax_id?: string | null
          verified?: boolean
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "businesses_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      destinations: {
        Row: {
          country: string
          id: string
          name: string
          slug: string
          sort_order: number
        }
        Insert: {
          country?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          country?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      expert_tips: {
        Row: {
          body: string
          created_at: string
          expert_id: string
          id: string
          is_example: boolean
          published: boolean
        }
        Insert: {
          body: string
          created_at?: string
          expert_id: string
          id?: string
          is_example?: boolean
          published?: boolean
        }
        Update: {
          body?: string
          created_at?: string
          expert_id?: string
          id?: string
          is_example?: boolean
          published?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "expert_tips_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
        ]
      }
      experts: {
        Row: {
          avatar_url: string | null
          bio: string
          id: string
          name: string
          role: string
          user_id: string | null
          verified: boolean
        }
        Insert: {
          avatar_url?: string | null
          bio?: string
          id?: string
          name: string
          role: string
          user_id?: string | null
          verified?: boolean
        }
        Update: {
          avatar_url?: string | null
          bio?: string
          id?: string
          name?: string
          role?: string
          user_id?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      offer_cards: {
        Row: {
          bank_card_id: string
          created_at: string
          offer_id: string
        }
        Insert: {
          bank_card_id: string
          created_at?: string
          offer_id: string
        }
        Update: {
          bank_card_id?: string
          created_at?: string
          offer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_cards_bank_card_id_fkey"
            columns: ["bank_card_id"]
            isOneToOne: false
            referencedRelation: "bank_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_cards_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_locations: {
        Row: {
          location_id: string
          offer_id: string
        }
        Insert: {
          location_id: string
          offer_id: string
        }
        Update: {
          location_id?: string
          offer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_locations_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_locations_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          address: string | null
          bank_card_id: string | null
          booking_url: string | null
          business_id: string | null
          contact: string
          created_at: string
          description: string
          destination_id: string | null
          discount_percent: number | null
          eligibility: string
          guests: number | null
          id: string
          image_url: string
          is_example: boolean
          location: string
          max_discount_bdt: number | null
          media_type: string
          min_spend_bdt: number | null
          nights: number | null
          offer_label: string | null
          offer_price_bdt: number | null
          original_price_bdt: number | null
          price_label: string
          published: boolean
          saving_label: string
          slug: string
          tags: string[]
          terms: string
          title: string
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          address?: string | null
          bank_card_id?: string | null
          booking_url?: string | null
          business_id?: string | null
          contact?: string
          created_at?: string
          description?: string
          destination_id?: string | null
          discount_percent?: number | null
          eligibility?: string
          guests?: number | null
          id?: string
          image_url: string
          is_example?: boolean
          location: string
          max_discount_bdt?: number | null
          media_type?: string
          min_spend_bdt?: number | null
          nights?: number | null
          offer_label?: string | null
          offer_price_bdt?: number | null
          original_price_bdt?: number | null
          price_label: string
          published?: boolean
          saving_label: string
          slug: string
          tags?: string[]
          terms?: string
          title: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          address?: string | null
          bank_card_id?: string | null
          booking_url?: string | null
          business_id?: string | null
          contact?: string
          created_at?: string
          description?: string
          destination_id?: string | null
          discount_percent?: number | null
          eligibility?: string
          guests?: number | null
          id?: string
          image_url?: string
          is_example?: boolean
          location?: string
          max_discount_bdt?: number | null
          media_type?: string
          min_spend_bdt?: number | null
          nights?: number | null
          offer_label?: string | null
          offer_price_bdt?: number | null
          original_price_bdt?: number | null
          price_label?: string
          published?: boolean
          saving_label?: string
          slug?: string
          tags?: string[]
          terms?: string
          title?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "offers_bank_card_id_fkey"
            columns: ["bank_card_id"]
            isOneToOne: false
            referencedRelation: "bank_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          bank_card_id: string | null
          body: string
          business_id: string
          category: string
          destination_id: string | null
          headline: string
          id: string
          image_url: string
          is_example: boolean
          link_url: string | null
          media_type: string
          posted_at: string
          published: boolean
          saved_label: string
          valid_until: string | null
        }
        Insert: {
          bank_card_id?: string | null
          body: string
          business_id: string
          category: string
          destination_id?: string | null
          headline: string
          id?: string
          image_url: string
          is_example?: boolean
          link_url?: string | null
          media_type?: string
          posted_at?: string
          published?: boolean
          saved_label: string
          valid_until?: string | null
        }
        Update: {
          bank_card_id?: string | null
          body?: string
          business_id?: string
          category?: string
          destination_id?: string | null
          headline?: string
          id?: string
          image_url?: string
          is_example?: boolean
          link_url?: string | null
          media_type?: string
          posted_at?: string
          published?: boolean
          saved_label?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_bank_card_id_fkey"
            columns: ["bank_card_id"]
            isOneToOne: false
            referencedRelation: "bank_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      publisher_access: {
        Row: {
          created_at: string
          email: string
          id: string
          invited_by: string | null
          is_active: boolean
          publisher_type: Database["public"]["Enums"]["publisher_type"]
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          is_active?: boolean
          publisher_type: Database["public"]["Enums"]["publisher_type"]
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          is_active?: boolean
          publisher_type?: Database["public"]["Enums"]["publisher_type"]
          user_id?: string | null
        }
        Relationships: []
      }
      reactions: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          user_id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          reason: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          reason?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          reason?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_items: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_cards: {
        Row: {
          bank_card_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          bank_card_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          bank_card_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_cards_bank_card_id_fkey"
            columns: ["bank_card_id"]
            isOneToOne: false
            referencedRelation: "bank_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_business_invitation: {
        Args: { _token: string }
        Returns: undefined
      }
      admin_list_users: {
        Args: never
        Returns: {
          created_at: string
          display_name: string
          email: string
          email_verified: boolean
          roles: string[]
          user_id: string
        }[]
      }
      admin_set_user_role: {
        Args: {
          _enabled: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      can_read_legacy_organization_media: {
        Args: { _bucket: string; _name: string }
        Returns: boolean
      }
      can_read_public_media: { Args: { _name: string }; Returns: boolean }
      can_upload_legacy_organization_media: {
        Args: { _bucket: string; _name: string }
        Returns: boolean
      }
      cancel_business_invitation: {
        Args: { _invitation_id: string }
        Returns: undefined
      }
      create_business_invitation: {
        Args: {
          _business_id: string
          _email: string
          _role: Database["public"]["Enums"]["business_staff_role"]
        }
        Returns: string
      }
      get_my_organizations: {
        Args: never
        Returns: {
          id: string
          name: string
          org_type: Database["public"]["Enums"]["organization_type"]
          rejection_reason: string
          slug: string
          status: Database["public"]["Enums"]["organization_status"]
        }[]
      }
      has_business_role: {
        Args: {
          _business_id: string
          _roles: Database["public"]["Enums"]["business_staff_role"][]
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      reaction_counts: {
        Args: { _item_type: string }
        Returns: {
          item_id: string
          total: number
        }[]
      }
      review_business: {
        Args: {
          _business_id: string
          _rejection_reason?: string
          _status: Database["public"]["Enums"]["organization_status"]
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "business" | "expert" | "user"
      business_staff_role: "owner" | "manager" | "editor"
      organization_status: "pending" | "approved" | "rejected" | "suspended"
      organization_type:
        | "bank"
        | "hotel"
        | "resort"
        | "restaurant"
        | "airline"
        | "tour_operator"
        | "other"
      publisher_type: "bank" | "business"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "business", "expert", "user"],
      business_staff_role: ["owner", "manager", "editor"],
      organization_status: ["pending", "approved", "rejected", "suspended"],
      organization_type: [
        "bank",
        "hotel",
        "resort",
        "restaurant",
        "airline",
        "tour_operator",
        "other",
      ],
      publisher_type: ["bank", "business"],
    },
  },
} as const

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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          banned: boolean
          channels_limit: number
          channels_used: number
          contact: string | null
          created_at: string
          device_id: string | null
          expires_at: string | null
          groups_limit: number
          groups_used: number
          ip: string | null
          login: string
          plan: string
          purchased_at: string | null
          status: string
          user_id: string
          vip_limit: number
          vip_used: number
        }
        ComputedFields: never
        Insert: {
          banned?: boolean
          channels_limit?: number
          channels_used?: number
          contact?: string | null
          created_at?: string
          device_id?: string | null
          expires_at?: string | null
          groups_limit?: number
          groups_used?: number
          ip?: string | null
          login: string
          plan?: string
          purchased_at?: string | null
          status?: string
          user_id: string
          vip_limit?: number
          vip_used?: number
        }
        Update: {
          banned?: boolean
          channels_limit?: number
          channels_used?: number
          contact?: string | null
          created_at?: string
          device_id?: string | null
          expires_at?: string | null
          groups_limit?: number
          groups_used?: number
          ip?: string | null
          login?: string
          plan?: string
          purchased_at?: string | null
          status?: string
          user_id?: string
          vip_limit?: number
          vip_used?: number
        }
        Relationships: []
      }
      bans: {
        Row: {
          created_at: string
          device_id: string | null
          id: string
          ip: string | null
          login: string | null
          reason: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id?: string | null
          id?: string
          ip?: string | null
          login?: string | null
          reason?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          device_id?: string | null
          id?: string
          ip?: string | null
          login?: string | null
          reason?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      listings: {
        Row: {
          category: string
          created_at: string
          id: string
          is_vip: boolean
          joins: number
          kind: string
          link: string
          name: string
          owner_id: string
          photo_url: string | null
          report_count: number
          status: string
          views: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          is_vip?: boolean
          joins?: number
          kind?: string
          link: string
          name: string
          owner_id: string
          photo_url?: string | null
          report_count?: number
          status?: string
          views?: number
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_vip?: boolean
          joins?: number
          kind?: string
          link?: string
          name?: string
          owner_id?: string
          photo_url?: string | null
          report_count?: number
          status?: string
          views?: number
        }
        Relationships: []
      }
      release_codes: {
        Row: {
          code: string
          created_at: string
          id: string
          plan: string
          plan_expires_at: string | null
          status: string
          used_at: string | null
          used_by: string | null
          used_login: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          plan: string
          plan_expires_at?: string | null
          status?: string
          used_at?: string | null
          used_by?: string | null
          used_login?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          plan?: string
          plan_expires_at?: string | null
          status?: string
          used_at?: string | null
          used_by?: string | null
          used_login?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          ip: string | null
          listing_id: string
          reason: string
          resolved: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          ip?: string | null
          listing_id: string
          reason: string
          resolved?: boolean
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          ip?: string | null
          listing_id?: string
          reason?: string
          resolved?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "reports_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          value: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          image_url: string | null
          login: string
          replied_at: string | null
          reply: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          image_url?: string | null
          login: string
          replied_at?: string | null
          reply?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          image_url?: string | null
          login?: string
          replied_at?: string | null
          reply?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      waitlist: {
        Row: {
          contact: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          contact: string
          created_at?: string
          id?: string
        }
        Update: {
          contact?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_joins: { Args: { _id: string }; Returns: undefined }
      increment_views: { Args: { _ids: string[] }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const

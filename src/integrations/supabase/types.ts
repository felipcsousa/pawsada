export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      hotels: {
        Row: {
          id: string
          owner_id: string
          name: string
          slug: string
          original_slug: string
          description: string
          requires_vaccination: boolean
          show_whatsapp_public: boolean
          show_email_public: boolean
          show_hours_public: boolean
          show_description_public: boolean
          whatsapp: string
          email: string | null
          check_in_time: string
          check_out_time: string
          accepts_dogs: boolean
          dog_sizes: string[]
          accepts_cats: boolean
          notes: string | null
          address: Json
          cover_image_url: string | null
          accent_color: string | null
          is_published: boolean
          created_at: string
          updated_at: string
          capacity_alert_threshold: number
          reservation_hold_hours: number
        }
        Insert: {
          id?: string
          owner_id: string
          name: string
          slug: string
          original_slug: string
          description?: string
          requires_vaccination?: boolean
          show_whatsapp_public?: boolean
          show_email_public?: boolean
          show_hours_public?: boolean
          show_description_public?: boolean
          whatsapp: string
          email?: string | null
          check_in_time: string
          check_out_time: string
          accepts_dogs?: boolean
          dog_sizes?: string[]
          accepts_cats?: boolean
          notes?: string | null
          address: Json
          cover_image_url?: string | null
          accent_color?: string | null
          is_published?: boolean
          created_at?: string
          updated_at?: string
          capacity_alert_threshold?: number
          reservation_hold_hours?: number
        }
        Update: {
          id?: string
          owner_id?: string
          name?: string
          slug?: string
          original_slug?: string
          description?: string
          requires_vaccination?: boolean
          show_whatsapp_public?: boolean
          show_email_public?: boolean
          show_hours_public?: boolean
          show_description_public?: boolean
          whatsapp?: string
          email?: string | null
          check_in_time?: string
          check_out_time?: string
          accepts_dogs?: boolean
          dog_sizes?: string[]
          accepts_cats?: boolean
          notes?: string | null
          address?: Json
          cover_image_url?: string | null
          accent_color?: string | null
          is_published?: boolean
          created_at?: string
          updated_at?: string
          capacity_alert_threshold?: number
          reservation_hold_hours?: number
        }
      }
      hotel_wings: {
        Row: {
          id: string
          hotel_id: string
          name: string
          description: string | null
          allowed_species: Database["public"]["Enums"]["pet_species"][]
          max_pets: number
          sharing_policy: Database["public"]["Enums"]["wing_sharing_policy"]
          pricing_strategy: Database["public"]["Enums"]["wing_pricing_strategy"]
          base_daily_rate: number
          price_per_pet: number
          additional_pet_rate: number | null
          max_pets_per_reservation: number | null
          allow_mixed_tutors: boolean
          notes: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          hotel_id: string
          name: string
          description?: string | null
          allowed_species?: Database["public"]["Enums"]["pet_species"][]
          max_pets: number
          sharing_policy?: Database["public"]["Enums"]["wing_sharing_policy"]
          pricing_strategy?: Database["public"]["Enums"]["wing_pricing_strategy"]
          base_daily_rate?: number
          price_per_pet?: number
          additional_pet_rate?: number | null
          max_pets_per_reservation?: number | null
          allow_mixed_tutors?: boolean
          notes?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          hotel_id?: string
          name?: string
          description?: string | null
          allowed_species?: Database["public"]["Enums"]["pet_species"][]
          max_pets?: number
          sharing_policy?: Database["public"]["Enums"]["wing_sharing_policy"]
          pricing_strategy?: Database["public"]["Enums"]["wing_pricing_strategy"]
          base_daily_rate?: number
          price_per_pet?: number
          additional_pet_rate?: number | null
          max_pets_per_reservation?: number | null
          allow_mixed_tutors?: boolean
          notes?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      hotel_wing_pricing_tiers: {
        Row: {
          id: string
          wing_id: string
          min_pets: number
          max_pets: number
          price_per_pet: number | null
          total_price: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wing_id: string
          min_pets?: number
          max_pets: number
          price_per_pet?: number | null
          total_price?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          wing_id?: string
          min_pets?: number
          max_pets?: number
          price_per_pet?: number | null
          total_price?: number | null
          created_at?: string
          updated_at?: string
        }
      }
      hotel_wing_special_rates: {
        Row: {
          id: string
          wing_id: string
          start_date: string
          end_date: string
          pricing_strategy: Database["public"]["Enums"]["wing_pricing_strategy"] | null
          base_daily_rate: number | null
          price_per_pet: number | null
          additional_pet_rate: number | null
          label: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wing_id: string
          start_date: string
          end_date: string
          pricing_strategy?: Database["public"]["Enums"]["wing_pricing_strategy"] | null
          base_daily_rate?: number | null
          price_per_pet?: number | null
          additional_pet_rate?: number | null
          label?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          wing_id?: string
          start_date?: string
          end_date?: string
          pricing_strategy?: Database["public"]["Enums"]["wing_pricing_strategy"] | null
          base_daily_rate?: number | null
          price_per_pet?: number | null
          additional_pet_rate?: number | null
          label?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      hotel_wing_blocked_periods: {
        Row: {
          id: string
          wing_id: string
          start_date: string
          end_date: string
          reason: string | null
          created_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          wing_id: string
          start_date: string
          end_date: string
          reason?: string | null
          created_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          wing_id?: string
          start_date?: string
          end_date?: string
          reason?: string | null
          created_at?: string
          created_by?: string | null
        }
      }
      hotel_reservations: {
        Row: {
          id: string
          hotel_id: string
          wing_id: string | null
          allocation_group_id: string | null
          status: Database["public"]["Enums"]["reservation_status"]
          source: Database["public"]["Enums"]["reservation_source"]
          stay_status: Database["public"]["Enums"]["reservation_stay_status"]
          check_in_date: string
          check_out_date: string
          check_in_window_start: string | null
          check_in_window_end: string | null
          check_out_window_start: string | null
          check_out_window_end: string | null
          actual_check_in_at: string | null
          actual_check_out_at: string | null
          checked_in_by: string | null
          checked_out_by: string | null
          pet_count: number
          pet_details: Json
          nightly_rate: number | null
          total_amount: number | null
          final_total_amount: number | null
          currency: string
          tutor_name: string
          tutor_whatsapp: string
          tutor_email: string | null
          notes: string | null
          check_in_note: string | null
          check_out_note: string | null
          no_show_note: string | null
          hold_expires_at: string | null
          alert_triggered: boolean
          created_at: string
          updated_at: string
          last_status_note: string | null
          last_status_actor: string | null
          last_status_changed_at: string | null
          tutor_id: string | null
        }
        Insert: {
          id?: string
          hotel_id: string
          wing_id?: string | null
          allocation_group_id?: string | null
          status?: Database["public"]["Enums"]["reservation_status"]
          source?: Database["public"]["Enums"]["reservation_source"]
          stay_status?: Database["public"]["Enums"]["reservation_stay_status"]
          check_in_date: string
          check_out_date: string
          check_in_window_start?: string | null
          check_in_window_end?: string | null
          check_out_window_start?: string | null
          check_out_window_end?: string | null
          actual_check_in_at?: string | null
          actual_check_out_at?: string | null
          checked_in_by?: string | null
          checked_out_by?: string | null
          pet_count: number
          pet_details?: Json
          nightly_rate?: number | null
          total_amount?: number | null
          final_total_amount?: number | null
          currency?: string
          tutor_name: string
          tutor_whatsapp: string
          tutor_email?: string | null
          notes?: string | null
          check_in_note?: string | null
          check_out_note?: string | null
          no_show_note?: string | null
          hold_expires_at?: string | null
          alert_triggered?: boolean
          created_at?: string
          updated_at?: string
          last_status_note?: string | null
          last_status_actor?: string | null
          last_status_changed_at?: string | null
          tutor_id?: string | null
        }
        Update: {
          id?: string
          hotel_id?: string
          wing_id?: string | null
          allocation_group_id?: string | null
          status?: Database["public"]["Enums"]["reservation_status"]
          source?: Database["public"]["Enums"]["reservation_source"]
          stay_status?: Database["public"]["Enums"]["reservation_stay_status"]
          check_in_date?: string
          check_out_date?: string
          check_in_window_start?: string | null
          check_in_window_end?: string | null
          check_out_window_start?: string | null
          check_out_window_end?: string | null
          actual_check_in_at?: string | null
          actual_check_out_at?: string | null
          checked_in_by?: string | null
          checked_out_by?: string | null
          pet_count?: number
          pet_details?: Json
          nightly_rate?: number | null
          total_amount?: number | null
          final_total_amount?: number | null
          currency?: string
          tutor_name?: string
          tutor_whatsapp?: string
          tutor_email?: string | null
          notes?: string | null
          check_in_note?: string | null
          check_out_note?: string | null
          no_show_note?: string | null
          hold_expires_at?: string | null
          alert_triggered?: boolean
          last_status_note?: string | null
          last_status_actor?: string | null
          last_status_changed_at?: string | null
          created_at?: string
          updated_at?: string
          tutor_id?: string | null
        }
      }
      hotel_pet_tutors: {
        Row: {
          id: string
          hotel_id: string
          pet_id: string
          tutor_id: string
          relationship: string | null
          created_at: string
        }
        Insert: {
          id?: string
          hotel_id: string
          pet_id: string
          tutor_id: string
          relationship?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          hotel_id?: string
          pet_id?: string
          tutor_id?: string
          relationship?: string | null
          created_at?: string
        }
      }
      hotel_pets: {
        Row: {
          id: string
          hotel_id: string
          name: string
          normalized_name: string
          species: Database["public"]["Enums"]["pet_species"]
          breed: string | null
          color: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          hotel_id: string
          name: string
          normalized_name: string
          species: Database["public"]["Enums"]["pet_species"]
          breed?: string | null
          color?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          hotel_id?: string
          name?: string
          normalized_name?: string
          species?: Database["public"]["Enums"]["pet_species"]
          breed?: string | null
          color?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      hotel_reservation_pets: {
        Row: {
          id: string
          hotel_id: string
          reservation_id: string
          pet_id: string | null
          pet_name_snapshot: string
          pet_species_snapshot: Database["public"]["Enums"]["pet_species"]
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          hotel_id: string
          reservation_id: string
          pet_id?: string | null
          pet_name_snapshot: string
          pet_species_snapshot: Database["public"]["Enums"]["pet_species"]
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          hotel_id?: string
          reservation_id?: string
          pet_id?: string | null
          pet_name_snapshot?: string
          pet_species_snapshot?: Database["public"]["Enums"]["pet_species"]
          notes?: string | null
          created_at?: string
        }
      }
      hotel_reservation_events: {
        Row: {
          id: string
          reservation_id: string
          hotel_id: string
          status: Database["public"]["Enums"]["reservation_status"]
          note: string | null
          actor_id: string | null
          actor_name: string | null
          actor_email: string | null
          created_at: string
        }
        Insert: {
          id?: string
          reservation_id: string
          hotel_id: string
          status: Database["public"]["Enums"]["reservation_status"]
          note?: string | null
          actor_id?: string | null
          actor_name?: string | null
          actor_email?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          reservation_id?: string
          hotel_id?: string
          status?: Database["public"]["Enums"]["reservation_status"]
          note?: string | null
          actor_id?: string | null
          actor_name?: string | null
          actor_email?: string | null
          created_at?: string
        }
      }
      hotel_tutors: {
        Row: {
          id: string
          hotel_id: string
          full_name: string
          normalized_name: string
          whatsapp: string
          normalized_whatsapp: string
          email: string | null
          notes: string | null
          last_seen_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          hotel_id: string
          full_name: string
          normalized_name: string
          whatsapp: string
          normalized_whatsapp: string
          email?: string | null
          notes?: string | null
          last_seen_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          hotel_id?: string
          full_name?: string
          normalized_name?: string
          whatsapp?: string
          normalized_whatsapp?: string
          email?: string | null
          notes?: string | null
          last_seen_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      hotel_wing_availability: {
        Row: {
          wing_id: string
          day: string
          max_pets: number
          reserved_pets: number
        }
      }
    }
    Functions: {
      is_hotel_owner: {
        Args: {
          hotel_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      pet_species: "dog" | "cat"
      wing_sharing_policy: "exclusive" | "same_owner" | "mixed"
      wing_pricing_strategy: "per_pet" | "base_plus_pet" | "tiered"
      reservation_status: "pending_owner_confirmation" | "owner_contacted" | "confirmed" | "declined" | "cancelled"
      reservation_source: "public_form" | "internal" | "imported"
      reservation_stay_status: "not_arrived" | "checked_in" | "checked_out" | "no_show"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
  : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
  : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

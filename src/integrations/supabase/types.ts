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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      beta_interests: {
        Row: {
          id: string
          full_name: string
          email: string
          hotel_name: string
          hotel_size: string
          whatsapp: string | null
          message: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          full_name: string
          email: string
          hotel_name: string
          hotel_size: string
          whatsapp?: string | null
          message?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          email?: string
          hotel_name?: string
          hotel_size?: string
          whatsapp?: string | null
          message?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      hotel_pet_tutors: {
        Row: {
          created_at: string
          hotel_id: string
          id: string
          pet_id: string
          relationship: string | null
          tutor_id: string
        }
        Insert: {
          created_at?: string
          hotel_id: string
          id?: string
          pet_id: string
          relationship?: string | null
          tutor_id: string
        }
        Update: {
          created_at?: string
          hotel_id?: string
          id?: string
          pet_id?: string
          relationship?: string | null
          tutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_pet_tutors_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_pet_tutors_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "hotel_pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_pet_tutors_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "hotel_tutors"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_pets: {
        Row: {
          breed: string | null
          color: string | null
          created_at: string
          hotel_id: string
          id: string
          name: string
          normalized_name: string
          notes: string | null
          species: Database["public"]["Enums"]["pet_species"]
          updated_at: string
        }
        Insert: {
          breed?: string | null
          color?: string | null
          created_at?: string
          hotel_id: string
          id?: string
          name: string
          normalized_name: string
          notes?: string | null
          species: Database["public"]["Enums"]["pet_species"]
          updated_at?: string
        }
        Update: {
          breed?: string | null
          color?: string | null
          created_at?: string
          hotel_id?: string
          id?: string
          name?: string
          normalized_name?: string
          notes?: string | null
          species?: Database["public"]["Enums"]["pet_species"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_pets_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_reservation_events: {
        Row: {
          actor_email: string | null
          actor_id: string | null
          actor_name: string | null
          changes_json: Json | null
          created_at: string
          event_type: string
          hotel_id: string
          id: string
          note: string | null
          reservation_id: string
          status: Database["public"]["Enums"]["reservation_status"]
        }
        Insert: {
          actor_email?: string | null
          actor_id?: string | null
          actor_name?: string | null
          changes_json?: Json | null
          created_at?: string
          event_type?: string
          hotel_id: string
          id?: string
          note?: string | null
          reservation_id: string
          status: Database["public"]["Enums"]["reservation_status"]
        }
        Update: {
          actor_email?: string | null
          actor_id?: string | null
          actor_name?: string | null
          changes_json?: Json | null
          created_at?: string
          event_type?: string
          hotel_id?: string
          id?: string
          note?: string | null
          reservation_id?: string
          status?: Database["public"]["Enums"]["reservation_status"]
        }
        Relationships: [
          {
            foreignKeyName: "hotel_reservation_events_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_reservation_events_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "hotel_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_reservation_pets: {
        Row: {
          created_at: string
          hotel_id: string
          id: string
          notes: string | null
          pet_id: string | null
          pet_name_snapshot: string
          pet_species_snapshot: Database["public"]["Enums"]["pet_species"]
          reservation_id: string
        }
        Insert: {
          created_at?: string
          hotel_id: string
          id?: string
          notes?: string | null
          pet_id?: string | null
          pet_name_snapshot: string
          pet_species_snapshot: Database["public"]["Enums"]["pet_species"]
          reservation_id: string
        }
        Update: {
          created_at?: string
          hotel_id?: string
          id?: string
          notes?: string | null
          pet_id?: string | null
          pet_name_snapshot?: string
          pet_species_snapshot?: Database["public"]["Enums"]["pet_species"]
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_reservation_pets_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_reservation_pets_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "hotel_pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_reservation_pets_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "hotel_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_reservations: {
        Row: {
          absent_pet_count: number
          actual_check_in_at: string | null
          actual_check_out_at: string | null
          alert_triggered: boolean
          allocation_group_id: string | null
          check_in_date: string
          check_in_note: string | null
          check_in_window_end: string | null
          check_in_window_start: string | null
          check_out_date: string
          check_out_note: string | null
          check_out_window_end: string | null
          check_out_window_start: string | null
          checked_in_by: string | null
          checked_out_by: string | null
          created_at: string
          currency: string
          final_total_amount: number | null
          hold_expires_at: string | null
          hotel_id: string
          id: string
          last_status_actor: string | null
          last_status_changed_at: string | null
          last_status_note: string | null
          nightly_rate: number | null
          no_show_note: string | null
          notes: string | null
          pet_count: number
          pet_details: Json
          price_adjustment_reason: string | null
          source: Database["public"]["Enums"]["reservation_source"]
          status: Database["public"]["Enums"]["reservation_status"]
          stay_status: Database["public"]["Enums"]["reservation_stay_status"]
          total_amount: number | null
          tutor_email: string | null
          tutor_id: string | null
          tutor_name: string
          tutor_whatsapp: string
          updated_at: string
          wing_id: string | null
        }
        Insert: {
          absent_pet_count?: number
          actual_check_in_at?: string | null
          actual_check_out_at?: string | null
          alert_triggered?: boolean
          allocation_group_id?: string | null
          check_in_date: string
          check_in_note?: string | null
          check_in_window_end?: string | null
          check_in_window_start?: string | null
          check_out_date: string
          check_out_note?: string | null
          check_out_window_end?: string | null
          check_out_window_start?: string | null
          checked_in_by?: string | null
          checked_out_by?: string | null
          created_at?: string
          currency?: string
          final_total_amount?: number | null
          hold_expires_at?: string | null
          hotel_id: string
          id?: string
          last_status_actor?: string | null
          last_status_changed_at?: string | null
          last_status_note?: string | null
          nightly_rate?: number | null
          no_show_note?: string | null
          notes?: string | null
          pet_count: number
          pet_details?: Json
          price_adjustment_reason?: string | null
          source?: Database["public"]["Enums"]["reservation_source"]
          status?: Database["public"]["Enums"]["reservation_status"]
          stay_status?: Database["public"]["Enums"]["reservation_stay_status"]
          total_amount?: number | null
          tutor_email?: string | null
          tutor_id?: string | null
          tutor_name: string
          tutor_whatsapp: string
          updated_at?: string
          wing_id?: string | null
        }
        Update: {
          absent_pet_count?: number
          actual_check_in_at?: string | null
          actual_check_out_at?: string | null
          alert_triggered?: boolean
          allocation_group_id?: string | null
          check_in_date?: string
          check_in_note?: string | null
          check_in_window_end?: string | null
          check_in_window_start?: string | null
          check_out_date?: string
          check_out_note?: string | null
          check_out_window_end?: string | null
          check_out_window_start?: string | null
          checked_in_by?: string | null
          checked_out_by?: string | null
          created_at?: string
          currency?: string
          final_total_amount?: number | null
          hold_expires_at?: string | null
          hotel_id?: string
          id?: string
          last_status_actor?: string | null
          last_status_changed_at?: string | null
          last_status_note?: string | null
          nightly_rate?: number | null
          no_show_note?: string | null
          notes?: string | null
          pet_count?: number
          pet_details?: Json
          price_adjustment_reason?: string | null
          source?: Database["public"]["Enums"]["reservation_source"]
          status?: Database["public"]["Enums"]["reservation_status"]
          stay_status?: Database["public"]["Enums"]["reservation_stay_status"]
          total_amount?: number | null
          tutor_email?: string | null
          tutor_id?: string | null
          tutor_name?: string
          tutor_whatsapp?: string
          updated_at?: string
          wing_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hotel_reservations_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_reservations_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "hotel_tutors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_reservations_wing_id_fkey"
            columns: ["wing_id"]
            isOneToOne: false
            referencedRelation: "hotel_wing_availability"
            referencedColumns: ["wing_id"]
          },
          {
            foreignKeyName: "hotel_reservations_wing_id_fkey"
            columns: ["wing_id"]
            isOneToOne: false
            referencedRelation: "hotel_wings"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_tutors: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          hotel_id: string
          id: string
          last_seen_at: string | null
          normalized_name: string
          normalized_whatsapp: string
          notes: string | null
          updated_at: string
          whatsapp: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          hotel_id: string
          id?: string
          last_seen_at?: string | null
          normalized_name: string
          normalized_whatsapp: string
          notes?: string | null
          updated_at?: string
          whatsapp: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          hotel_id?: string
          id?: string
          last_seen_at?: string | null
          normalized_name?: string
          normalized_whatsapp?: string
          notes?: string | null
          updated_at?: string
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_tutors_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_wing_blocked_periods: {
        Row: {
          created_at: string
          created_by: string | null
          end_date: string
          id: string
          reason: string | null
          start_date: string
          wing_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          end_date: string
          id?: string
          reason?: string | null
          start_date: string
          wing_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_date?: string
          id?: string
          reason?: string | null
          start_date?: string
          wing_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_wing_blocked_periods_wing_id_fkey"
            columns: ["wing_id"]
            isOneToOne: false
            referencedRelation: "hotel_wing_availability"
            referencedColumns: ["wing_id"]
          },
          {
            foreignKeyName: "hotel_wing_blocked_periods_wing_id_fkey"
            columns: ["wing_id"]
            isOneToOne: false
            referencedRelation: "hotel_wings"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_wing_pricing_tiers: {
        Row: {
          created_at: string
          id: string
          max_pets: number
          min_pets: number
          price_per_pet: number | null
          total_price: number | null
          updated_at: string
          wing_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          max_pets: number
          min_pets?: number
          price_per_pet?: number | null
          total_price?: number | null
          updated_at?: string
          wing_id: string
        }
        Update: {
          created_at?: string
          id?: string
          max_pets?: number
          min_pets?: number
          price_per_pet?: number | null
          total_price?: number | null
          updated_at?: string
          wing_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_wing_pricing_tiers_wing_id_fkey"
            columns: ["wing_id"]
            isOneToOne: false
            referencedRelation: "hotel_wing_availability"
            referencedColumns: ["wing_id"]
          },
          {
            foreignKeyName: "hotel_wing_pricing_tiers_wing_id_fkey"
            columns: ["wing_id"]
            isOneToOne: false
            referencedRelation: "hotel_wings"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_wing_special_rates: {
        Row: {
          additional_pet_rate: number | null
          base_daily_rate: number | null
          created_at: string
          end_date: string
          id: string
          label: string | null
          price_per_pet: number | null
          pricing_strategy:
          | Database["public"]["Enums"]["wing_pricing_strategy"]
          | null
          start_date: string
          updated_at: string
          wing_id: string
        }
        Insert: {
          additional_pet_rate?: number | null
          base_daily_rate?: number | null
          created_at?: string
          end_date: string
          id?: string
          label?: string | null
          price_per_pet?: number | null
          pricing_strategy?:
          | Database["public"]["Enums"]["wing_pricing_strategy"]
          | null
          start_date: string
          updated_at?: string
          wing_id: string
        }
        Update: {
          additional_pet_rate?: number | null
          base_daily_rate?: number | null
          created_at?: string
          end_date?: string
          id?: string
          label?: string | null
          price_per_pet?: number | null
          pricing_strategy?:
          | Database["public"]["Enums"]["wing_pricing_strategy"]
          | null
          start_date?: string
          updated_at?: string
          wing_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_wing_special_rates_wing_id_fkey"
            columns: ["wing_id"]
            isOneToOne: false
            referencedRelation: "hotel_wing_availability"
            referencedColumns: ["wing_id"]
          },
          {
            foreignKeyName: "hotel_wing_special_rates_wing_id_fkey"
            columns: ["wing_id"]
            isOneToOne: false
            referencedRelation: "hotel_wings"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_wings: {
        Row: {
          additional_pet_rate: number | null
          allow_mixed_tutors: boolean
          allowed_species: Database["public"]["Enums"]["pet_species"][]
          base_daily_rate: number
          capacity_control: boolean
          created_at: string
          description: string | null
          hotel_id: string
          id: string
          is_active: boolean
          max_pets: number
          max_pets_per_reservation: number | null
          name: string
          notes: string | null
          price_per_pet: number
          pricing_strategy: Database["public"]["Enums"]["wing_pricing_strategy"]
          sharing_policy: Database["public"]["Enums"]["wing_sharing_policy"]
          updated_at: string
        }
        Insert: {
          additional_pet_rate?: number | null
          allow_mixed_tutors?: boolean
          allowed_species?: Database["public"]["Enums"]["pet_species"][]
          base_daily_rate?: number
          capacity_control?: boolean
          created_at?: string
          description?: string | null
          hotel_id: string
          id?: string
          is_active?: boolean
          max_pets: number
          max_pets_per_reservation?: number | null
          name: string
          notes?: string | null
          price_per_pet?: number
          pricing_strategy?: Database["public"]["Enums"]["wing_pricing_strategy"]
          sharing_policy?: Database["public"]["Enums"]["wing_sharing_policy"]
          updated_at?: string
        }
        Update: {
          additional_pet_rate?: number | null
          allow_mixed_tutors?: boolean
          allowed_species?: Database["public"]["Enums"]["pet_species"][]
          base_daily_rate?: number
          capacity_control?: boolean
          created_at?: string
          description?: string | null
          hotel_id?: string
          id?: string
          is_active?: boolean
          max_pets?: number
          max_pets_per_reservation?: number | null
          name?: string
          notes?: string | null
          price_per_pet?: number
          pricing_strategy?: Database["public"]["Enums"]["wing_pricing_strategy"]
          sharing_policy?: Database["public"]["Enums"]["wing_sharing_policy"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_wings_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      hotels: {
        Row: {
          accent_color: string | null
          accepts_cats: boolean
          accepts_dogs: boolean
          address: Json
          capacity_alert_threshold: number
          capacity_mode: Database["public"]["Enums"]["capacity_mode"]
          check_in_time: string
          check_out_time: string
          cover_image_url: string | null
          created_at: string
          description: string
          dog_sizes: Database["public"]["Enums"]["dog_size"][]
          email: string | null
          id: string
          is_published: boolean
          logo_url: string | null
          name: string
          notes: string | null
          original_slug: string
          owner_id: string
          requires_vaccination: boolean
          reservation_hold_hours: number
          show_description_public: boolean
          show_email_public: boolean
          show_hours_public: boolean
          show_whatsapp_public: boolean
          slug: string
          updated_at: string
          whatsapp: string
        }
        Insert: {
          accent_color?: string | null
          accepts_cats?: boolean
          accepts_dogs?: boolean
          address: Json
          capacity_alert_threshold?: number
          capacity_mode?: Database["public"]["Enums"]["capacity_mode"]
          check_in_time: string
          check_out_time: string
          cover_image_url?: string | null
          created_at?: string
          description: string
          dog_sizes?: Database["public"]["Enums"]["dog_size"][]
          email?: string | null
          id?: string
          is_published?: boolean
          logo_url?: string | null
          name: string
          notes?: string | null
          original_slug: string
          owner_id: string
          requires_vaccination?: boolean
          reservation_hold_hours?: number
          show_description_public?: boolean
          show_email_public?: boolean
          show_hours_public?: boolean
          show_whatsapp_public?: boolean
          slug: string
          updated_at?: string
          whatsapp: string
        }
        Update: {
          accent_color?: string | null
          accepts_cats?: boolean
          accepts_dogs?: boolean
          address?: Json
          capacity_alert_threshold?: number
          capacity_mode?: Database["public"]["Enums"]["capacity_mode"]
          check_in_time?: string
          check_out_time?: string
          cover_image_url?: string | null
          created_at?: string
          description?: string
          dog_sizes?: Database["public"]["Enums"]["dog_size"][]
          email?: string | null
          id?: string
          is_published?: boolean
          logo_url?: string | null
          name?: string
          notes?: string | null
          original_slug?: string
          owner_id?: string
          requires_vaccination?: boolean
          reservation_hold_hours?: number
          show_description_public?: boolean
          show_email_public?: boolean
          show_hours_public?: boolean
          show_whatsapp_public?: boolean
          slug?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          id: string
          user_id: string | null
          name: string
          email: string
          description: string
          status: "open" | "in_progress" | "resolved" | "closed"
          priority: "low" | "medium" | "high" | "urgent"
          url: string | null
          user_agent: string | null
          metadata: Json
          created_at: string
          updated_at: string
          resolved_at: string | null
        }
        Insert: {
          id?: string
          user_id?: string | null
          name: string
          email: string
          description: string
          status?: "open" | "in_progress" | "resolved" | "closed"
          priority?: "low" | "medium" | "high" | "urgent"
          url?: string | null
          user_agent?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
          resolved_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string | null
          name?: string
          email?: string
          description?: string
          status?: "open" | "in_progress" | "resolved" | "closed"
          priority?: "low" | "medium" | "high" | "urgent"
          url?: string | null
          user_agent?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
          resolved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      support_ticket_comments: {
        Row: {
          id: string
          ticket_id: string
          user_id: string | null
          author_name: string
          author_email: string
          is_internal: boolean
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          ticket_id: string
          user_id?: string | null
          author_name: string
          author_email: string
          is_internal?: boolean
          content: string
          created_at?: string
        }
        Update: {
          id?: string
          ticket_id?: string
          user_id?: string | null
          author_name?: string
          author_email?: string
          is_internal?: boolean
          content?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_comments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_ticket_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_daily_metrics: {
        Row: {
          id: string
          date: string
          signups: number
          daily_active_users: number
          sessions: number
          page_views: number
          created_at: string
        }
        Insert: {
          id?: string
          date: string
          signups?: number
          daily_active_users?: number
          sessions?: number
          page_views?: number
          created_at?: string
        }
        Update: {
          id?: string
          date?: string
          signups?: number
          daily_active_users?: number
          sessions?: number
          page_views?: number
          created_at?: string
        }
        Relationships: []
      }
      analytics_nps: {
        Row: {
          id: string
          score: number
          feedback: string | null
          context: string | null
          user_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          score: number
          feedback?: string | null
          context?: string | null
          user_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          score?: number
          feedback?: string | null
          context?: string | null
          user_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_nps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      analytics_events: {
        Row: {
          id: string
          event_name: string
          event_version: number | null
          properties: Json | null
          path: string | null
          referrer: string | null
          session_id: string | null
          user_id: string | null
          client_event_id: string
          timestamp: string
          created_at: string
        }
        Insert: {
          id?: string
          event_name: string
          event_version?: number | null
          properties?: Json | null
          path?: string | null
          referrer?: string | null
          session_id?: string | null
          user_id?: string | null
          client_event_id: string
          timestamp: string
          created_at?: string
        }
        Update: {
          id?: string
          event_name?: string
          event_version?: number | null
          properties?: Json | null
          path?: string | null
          referrer?: string | null
          session_id?: string | null
          user_id?: string | null
          client_event_id?: string
          timestamp?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      hotel_wing_availability: {
        Row: {
          day: string | null
          max_pets: number | null
          reserved_pets: number | null
          wing_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      cancel_expired_holds: {
        Args: never
        Returns: {
          cancelled_count: number
          cancelled_ids: string[]
        }[]
      }
      is_hotel_owner: { Args: { hotel_id: string }; Returns: boolean }
      get_conversion_funnel: {
        Args: { start_date: string; end_date: string }
        Returns: {
          step_name: string
          unique_users: number
          conversion_rate: number
        }[]
      }
      get_dau_mau: {
        Args: { target_date: string }
        Returns: {
          dau: number
          mau: number
          dau_mau_ratio: number
        }[]
      }
    }
    Enums: {
      capacity_mode: "managed" | "simplified"
      dog_size: "small" | "medium" | "large"
      pet_species: "dog" | "cat"
      reservation_source: "public_form" | "internal" | "imported"
      reservation_status:
      | "pending_owner_confirmation"
      | "owner_contacted"
      | "confirmed"
      | "declined"
      | "cancelled"
      reservation_stay_status:
      | "not_arrived"
      | "checked_in"
      | "checked_out"
      | "no_show"
      wing_pricing_strategy: "per_pet" | "base_plus_pet" | "tiered"
      wing_sharing_policy: "exclusive" | "same_owner" | "mixed"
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

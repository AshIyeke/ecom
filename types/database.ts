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
    PostgrestVersion: "14.4"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          area: string | null
          country: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          landmark: string | null
          lga: string | null
          phone: string | null
          recipient_name: string | null
          state: string
          street: string
          updated_at: string
          user_id: string
          zone: string | null
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          country?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          landmark?: string | null
          lga?: string | null
          phone?: string | null
          recipient_name?: string | null
          state: string
          street: string
          updated_at?: string
          user_id: string
          zone?: string | null
        }
        Update: {
          area?: string | null
          country?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          landmark?: string | null
          lga?: string | null
          phone?: string | null
          recipient_name?: string | null
          state?: string
          street?: string
          updated_at?: string
          user_id?: string
          zone?: string | null
        }
        Relationships: []
      }
      atelier_bookings: {
        Row: {
          created_at: string
          credited_to_order_id: string | null
          email: string | null
          fee_ngn: number
          id: string
          kind: string
          minutes: number
          name: string
          notes: string | null
          phone: string | null
          starts_at: string
          status: Database["public"]["Enums"]["booking_status"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credited_to_order_id?: string | null
          email?: string | null
          fee_ngn?: number
          id?: string
          kind: string
          minutes?: number
          name: string
          notes?: string | null
          phone?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["booking_status"]
          user_id?: string | null
        }
        Update: {
          created_at?: string
          credited_to_order_id?: string | null
          email?: string | null
          fee_ngn?: number
          id?: string
          kind?: string
          minutes?: number
          name?: string
          notes?: string | null
          phone?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["booking_status"]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "atelier_bookings_credited_to_order_id_fkey"
            columns: ["credited_to_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string | null
          created_at: string
          diff: Json | null
          entity: string
          entity_id: string | null
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          diff?: Json | null
          entity: string
          entity_id?: string | null
          id?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          diff?: Json | null
          entity?: string
          entity_id?: string | null
          id?: never
        }
        Relationships: []
      }
      banners: {
        Row: {
          body: string | null
          cta_href: string | null
          cta_label: string | null
          ends_at: string | null
          id: string
          image_url: string | null
          placement: string
          sort: number
          starts_at: string | null
          status: Database["public"]["Enums"]["publish_status"]
          title: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          cta_href?: string | null
          cta_label?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          placement: string
          sort?: number
          starts_at?: string | null
          status?: Database["public"]["Enums"]["publish_status"]
          title?: string | null
        }
        Update: {
          body?: string | null
          cta_href?: string | null
          cta_label?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          placement?: string
          sort?: number
          starts_at?: string | null
          status?: Database["public"]["Enums"]["publish_status"]
          title?: string | null
        }
        Relationships: []
      }
      batches: {
        Row: {
          code: string
          decant_date: string | null
          harvest_id: string | null
          id: string
          photos: string[]
          po_line_id: string | null
          production_run_id: string | null
          received_at: string
          source: Database["public"]["Enums"]["batch_source"]
          units: number
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          decant_date?: string | null
          harvest_id?: string | null
          id?: string
          photos?: string[]
          po_line_id?: string | null
          production_run_id?: string | null
          received_at?: string
          source: Database["public"]["Enums"]["batch_source"]
          units?: number
          variant_id: string
        }
        Update: {
          code?: string
          decant_date?: string | null
          harvest_id?: string | null
          id?: string
          photos?: string[]
          po_line_id?: string | null
          production_run_id?: string | null
          received_at?: string
          source?: Database["public"]["Enums"]["batch_source"]
          units?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "batches_harvest_id_fkey"
            columns: ["harvest_id"]
            isOneToOne: false
            referencedRelation: "harvests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "batches_po_line_id_fkey"
            columns: ["po_line_id"]
            isOneToOne: false
            referencedRelation: "po_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "batches_production_run_id_fkey"
            columns: ["production_run_id"]
            isOneToOne: false
            referencedRelation: "production_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "batches_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "batches_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      brands: {
        Row: {
          country: string | null
          created_at: string
          default_shelf: Database["public"]["Enums"]["shelf"]
          founded: number | null
          founded_note: string | null
          image_credit: string | null
          image_url: string | null
          intro: string | null
          is_own: boolean
          name: string
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: Database["public"]["Enums"]["publish_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          default_shelf?: Database["public"]["Enums"]["shelf"]
          founded?: number | null
          founded_note?: string | null
          image_credit?: string | null
          image_url?: string | null
          intro?: string | null
          is_own?: boolean
          name: string
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: Database["public"]["Enums"]["publish_status"]
          updated_at?: string
        }
        Update: {
          country?: string | null
          created_at?: string
          default_shelf?: Database["public"]["Enums"]["shelf"]
          founded?: number | null
          founded_note?: string | null
          image_credit?: string | null
          image_url?: string | null
          intro?: string | null
          is_own?: boolean
          name?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["publish_status"]
          updated_at?: string
        }
        Relationships: []
      }
      bundle_items: {
        Row: {
          bundle_id: string
          id: string
          qty: number
          role: string
          sort: number
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          bundle_id: string
          id?: string
          qty?: number
          role: string
          sort?: number
          variant_id: string
        }
        Update: {
          bundle_id?: string
          id?: string
          qty?: number
          role?: string
          sort?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "bundle_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      bundles: {
        Row: {
          contents_note: string | null
          created_at: string
          credit_days: number | null
          credit_ngn: number | null
          description: string | null
          discount_pct: number | null
          fixed_price_ngn: number | null
          id: string
          image_url: string | null
          kind: Database["public"]["Enums"]["bundle_kind"]
          name: string
          price_status: string | null
          slug: string
          sort: number
          status: Database["public"]["Enums"]["publish_status"]
          updated_at: string
          vial_ml: number | null
          vials: number | null
        }
        ComputedFields: never
        Insert: {
          contents_note?: string | null
          created_at?: string
          credit_days?: number | null
          credit_ngn?: number | null
          description?: string | null
          discount_pct?: number | null
          fixed_price_ngn?: number | null
          id?: string
          image_url?: string | null
          kind: Database["public"]["Enums"]["bundle_kind"]
          name: string
          price_status?: string | null
          slug: string
          sort?: number
          status?: Database["public"]["Enums"]["publish_status"]
          updated_at?: string
          vial_ml?: number | null
          vials?: number | null
        }
        Update: {
          contents_note?: string | null
          created_at?: string
          credit_days?: number | null
          credit_ngn?: number | null
          description?: string | null
          discount_pct?: number | null
          fixed_price_ngn?: number | null
          id?: string
          image_url?: string | null
          kind?: Database["public"]["Enums"]["bundle_kind"]
          name?: string
          price_status?: string | null
          slug?: string
          sort?: number
          status?: Database["public"]["Enums"]["publish_status"]
          updated_at?: string
          vial_ml?: number | null
          vials?: number | null
        }
        Relationships: []
      }
      cart_lines: {
        Row: {
          bundle_id: string | null
          bundle_variant_ids: string[]
          cart_id: string
          created_at: string
          engraving: string | null
          id: string
          qty: number
          variant_id: string | null
          price_cart_line: Json | null
        }
        ComputedFields: "price_cart_line"
        Insert: {
          bundle_id?: string | null
          bundle_variant_ids?: string[]
          cart_id: string
          created_at?: string
          engraving?: string | null
          id?: string
          qty?: number
          variant_id?: string | null
        }
        Update: {
          bundle_id?: string | null
          bundle_variant_ids?: string[]
          cart_id?: string
          created_at?: string
          engraving?: string | null
          id?: string
          qty?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_lines_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_lines_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "cart_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          abandoned_notified_at: string | null
          converted_order_id: string | null
          created_at: string
          discount_code: string | null
          email: string | null
          free_samples: string[]
          gift: NonNullable<Json>
          guest_token: string | null
          id: string
          marketing_consent: boolean
          phone: string | null
          staff_draft: boolean
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          abandoned_notified_at?: string | null
          converted_order_id?: string | null
          created_at?: string
          discount_code?: string | null
          email?: string | null
          free_samples?: string[]
          gift?: NonNullable<Json>
          guest_token?: string | null
          id?: string
          marketing_consent?: boolean
          phone?: string | null
          staff_draft?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          abandoned_notified_at?: string | null
          converted_order_id?: string | null
          created_at?: string
          discount_code?: string | null
          email?: string | null
          free_samples?: string[]
          gift?: NonNullable<Json>
          guest_token?: string | null
          id?: string
          marketing_consent?: boolean
          phone?: string | null
          staff_draft?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "carts_converted_order_fk"
            columns: ["converted_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_items: {
        Row: {
          collection_id: string
          note: string | null
          product_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          note?: string | null
          product_id: string
          sort?: number
        }
        Update: {
          collection_id?: string
          note?: string | null
          product_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          ends_at: string | null
          hero_image_url: string | null
          id: string
          intro: string | null
          lead_product_id: string | null
          limited: boolean
          name: string
          seo_description: string | null
          seo_title: string | null
          slug: string
          sort: number
          starts_at: string | null
          status: Database["public"]["Enums"]["publish_status"]
          target_size: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at?: string | null
          hero_image_url?: string | null
          id?: string
          intro?: string | null
          lead_product_id?: string | null
          limited?: boolean
          name: string
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sort?: number
          starts_at?: string | null
          status?: Database["public"]["Enums"]["publish_status"]
          target_size?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          hero_image_url?: string | null
          id?: string
          intro?: string | null
          lead_product_id?: string | null
          limited?: boolean
          name?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sort?: number
          starts_at?: string | null
          status?: Database["public"]["Enums"]["publish_status"]
          target_size?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collections_lead_product_id_fkey"
            columns: ["lead_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_log: {
        Row: {
          channel: Database["public"]["Enums"]["channel"] | null
          created_at: string
          detail: Json | null
          email: string | null
          granted: boolean
          id: number
          phone: string | null
          purpose: string
          source: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: Database["public"]["Enums"]["channel"] | null
          created_at?: string
          detail?: Json | null
          email?: string | null
          granted: boolean
          id?: never
          phone?: string | null
          purpose?: string
          source?: string | null
          user_id?: string | null
        }
        Update: {
          channel?: Database["public"]["Enums"]["channel"] | null
          created_at?: string
          detail?: Json | null
          email?: string | null
          granted?: boolean
          id?: never
          phone?: string | null
          purpose?: string
          source?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string | null
          id: string
          message: string
          name: string
          order_number: string | null
          phone: string | null
          status: string
          topic: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          message: string
          name: string
          order_number?: string | null
          phone?: string | null
          status?: string
          topic?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          message?: string
          name?: string
          order_number?: string | null
          phone?: string | null
          status?: string
          topic?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      content_blocks: {
        Row: {
          key: string
          status: Database["public"]["Enums"]["publish_status"]
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          status?: Database["public"]["Enums"]["publish_status"]
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          status?: Database["public"]["Enums"]["publish_status"]
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      conversation_messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          direction: string
          id: string
          staff_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          direction: string
          id?: string
          staff_id?: string | null
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          direction?: string
          id?: string
          staff_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          assigned_to: string | null
          channel: string
          contact: string | null
          created_at: string
          id: string
          last_message_at: string
          order_id: string | null
          status: string
          subject: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          channel: string
          contact?: string | null
          created_at?: string
          id?: string
          last_message_at?: string
          order_id?: string | null
          status?: string
          subject?: string | null
          user_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          channel?: string
          contact?: string | null
          created_at?: string
          id?: string
          last_message_at?: string
          order_id?: string | null
          status?: string
          subject?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_order_fk"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      deliveries: {
        Row: {
          attempts: number
          booked_at: string | null
          courier: string | null
          courier_reference: string | null
          created_at: string
          delivered_at: string | null
          dispatched_at: string | null
          failed_reason: string | null
          id: string
          method: string
          order_id: string
          proof_photo_path: string | null
          rider_first_name: string | null
          rider_phone: string | null
          tracking_url: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          booked_at?: string | null
          courier?: string | null
          courier_reference?: string | null
          created_at?: string
          delivered_at?: string | null
          dispatched_at?: string | null
          failed_reason?: string | null
          id?: string
          method: string
          order_id: string
          proof_photo_path?: string | null
          rider_first_name?: string | null
          rider_phone?: string | null
          tracking_url?: string | null
        }
        Update: {
          attempts?: number
          booked_at?: string | null
          courier?: string | null
          courier_reference?: string | null
          created_at?: string
          delivered_at?: string | null
          dispatched_at?: string | null
          failed_reason?: string | null
          id?: string
          method?: string
          order_id?: string
          proof_photo_path?: string | null
          rider_first_name?: string | null
          rider_phone?: string | null
          tracking_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_areas: {
        Row: {
          active: boolean
          area: string
          id: string
          lga: string | null
          state: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          area: string
          id?: string
          lga?: string | null
          state: string
          zone: string
        }
        Update: {
          active?: boolean
          area?: string
          id?: string
          lga?: string | null
          state?: string
          zone?: string
        }
        Relationships: []
      }
      discount_codes: {
        Row: {
          active: boolean
          applies_to: NonNullable<Json>
          code: string
          created_at: string
          created_by: string | null
          email: string | null
          ends_at: string | null
          first_order_only: boolean
          id: string
          max_discount_ngn: number | null
          max_uses: number | null
          max_uses_per_customer: number | null
          min_order_ngn: number | null
          note: string | null
          origin_order_id: string | null
          starts_at: string | null
          type: Database["public"]["Enums"]["discount_type"]
          user_id: string | null
          uses: number
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          applies_to?: NonNullable<Json>
          code: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          ends_at?: string | null
          first_order_only?: boolean
          id?: string
          max_discount_ngn?: number | null
          max_uses?: number | null
          max_uses_per_customer?: number | null
          min_order_ngn?: number | null
          note?: string | null
          origin_order_id?: string | null
          starts_at?: string | null
          type: Database["public"]["Enums"]["discount_type"]
          user_id?: string | null
          uses?: number
          value?: number
        }
        Update: {
          active?: boolean
          applies_to?: NonNullable<Json>
          code?: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          ends_at?: string | null
          first_order_only?: boolean
          id?: string
          max_discount_ngn?: number | null
          max_uses?: number | null
          max_uses_per_customer?: number | null
          min_order_ngn?: number | null
          note?: string | null
          origin_order_id?: string | null
          starts_at?: string | null
          type?: Database["public"]["Enums"]["discount_type"]
          user_id?: string | null
          uses?: number
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "discount_codes_origin_order_id_fkey"
            columns: ["origin_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_redemptions: {
        Row: {
          amount_ngn: number
          code_id: string
          created_at: string
          email: string | null
          id: string
          order_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_ngn: number
          code_id: string
          created_at?: string
          email?: string | null
          id?: string
          order_id: string
          user_id?: string | null
        }
        Update: {
          amount_ngn?: number
          code_id?: string
          created_at?: string
          email?: string | null
          id?: string
          order_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discount_redemptions_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      event_enquiries: {
        Row: {
          budget_ngn: number | null
          company: string | null
          created_at: string
          email: string
          event_date: string | null
          id: string
          kind: string
          message: string | null
          name: string
          phone: string | null
          quantity: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          budget_ngn?: number | null
          company?: string | null
          created_at?: string
          email: string
          event_date?: string | null
          id?: string
          kind: string
          message?: string | null
          name: string
          phone?: string | null
          quantity?: number | null
          status?: string
        }
        Update: {
          budget_ngn?: number | null
          company?: string | null
          created_at?: string
          email?: string
          event_date?: string | null
          id?: string
          kind?: string
          message?: string | null
          name?: string
          phone?: string | null
          quantity?: number | null
          status?: string
        }
        Relationships: []
      }
      families: {
        Row: {
          gem: string
          id: string
          key_notes: string[]
          name: string
          sort: number
          story: string | null
        }
        ComputedFields: never
        Insert: {
          gem: string
          id: string
          key_notes?: string[]
          name: string
          sort?: number
          story?: string | null
        }
        Update: {
          gem?: string
          id?: string
          key_notes?: string[]
          name?: string
          sort?: number
          story?: string | null
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer_md: string
          id: string
          question: string
          sort: number
          status: Database["public"]["Enums"]["publish_status"]
          topic: string
        }
        ComputedFields: never
        Insert: {
          answer_md: string
          id?: string
          question: string
          sort?: number
          status?: Database["public"]["Enums"]["publish_status"]
          topic: string
        }
        Update: {
          answer_md?: string
          id?: string
          question?: string
          sort?: number
          status?: Database["public"]["Enums"]["publish_status"]
          topic?: string
        }
        Relationships: []
      }
      finder_results: {
        Row: {
          alternate_ids: string[]
          anon_token: string | null
          answers: NonNullable<Json>
          created_at: string
          id: string
          ordered: boolean
          profile_words: string[]
          reasons: string[]
          saved: boolean
          share_token: string
          top_product_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          alternate_ids?: string[]
          anon_token?: string | null
          answers: NonNullable<Json>
          created_at?: string
          id?: string
          ordered?: boolean
          profile_words?: string[]
          reasons?: string[]
          saved?: boolean
          share_token?: string
          top_product_id?: string | null
          user_id?: string | null
        }
        Update: {
          alternate_ids?: string[]
          anon_token?: string | null
          answers?: NonNullable<Json>
          created_at?: string
          id?: string
          ordered?: boolean
          profile_words?: string[]
          reasons?: string[]
          saved?: boolean
          share_token?: string
          top_product_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "finder_results_top_product_id_fkey"
            columns: ["top_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_card_ledger: {
        Row: {
          amount_ngn: number
          created_at: string
          gift_card_id: string
          id: number
          note: string | null
          order_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_ngn: number
          created_at?: string
          gift_card_id: string
          id?: never
          note?: string | null
          order_id?: string | null
        }
        Update: {
          amount_ngn?: number
          created_at?: string
          gift_card_id?: string
          id?: never
          note?: string | null
          order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gift_card_ledger_gift_card_id_fkey"
            columns: ["gift_card_id"]
            isOneToOne: false
            referencedRelation: "gift_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_card_ledger_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_cards: {
        Row: {
          amount_ngn: number
          balance_ngn: number
          code: string
          created_at: string
          design: string | null
          expires_at: string | null
          id: string
          message: string | null
          order_id: string | null
          purchaser_email: string | null
          purchaser_id: string | null
          recipient_email: string | null
          recipient_name: string | null
          recipient_phone: string | null
          send_on: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["gift_card_status"]
        }
        ComputedFields: never
        Insert: {
          amount_ngn: number
          balance_ngn: number
          code: string
          created_at?: string
          design?: string | null
          expires_at?: string | null
          id?: string
          message?: string | null
          order_id?: string | null
          purchaser_email?: string | null
          purchaser_id?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          send_on?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["gift_card_status"]
        }
        Update: {
          amount_ngn?: number
          balance_ngn?: number
          code?: string
          created_at?: string
          design?: string | null
          expires_at?: string | null
          id?: string
          message?: string | null
          order_id?: string | null
          purchaser_email?: string | null
          purchaser_id?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          send_on?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["gift_card_status"]
        }
        Relationships: [
          {
            foreignKeyName: "gift_cards_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      harvests: {
        Row: {
          batch: string | null
          bottles: number | null
          bottling_year: number | null
          country: string
          created_at: string
          grower: string | null
          harvest_year: number | null
          id: string
          image_url: string | null
          material: string | null
          open_question: string | null
          region: string
          rested_years: number | null
          status: string
          story: string | null
        }
        ComputedFields: never
        Insert: {
          batch?: string | null
          bottles?: number | null
          bottling_year?: number | null
          country: string
          created_at?: string
          grower?: string | null
          harvest_year?: number | null
          id: string
          image_url?: string | null
          material?: string | null
          open_question?: string | null
          region: string
          rested_years?: number | null
          status?: string
          story?: string | null
        }
        Update: {
          batch?: string | null
          bottles?: number | null
          bottling_year?: number | null
          country?: string
          created_at?: string
          grower?: string | null
          harvest_year?: number | null
          id?: string
          image_url?: string | null
          material?: string | null
          open_question?: string | null
          region?: string
          rested_years?: number | null
          status?: string
          story?: string | null
        }
        Relationships: []
      }
      journal_posts: {
        Row: {
          author: string | null
          body_md: string
          bundle_slugs: string[]
          card_image_url: string | null
          created_at: string
          featured: boolean
          hero_image_url: string | null
          id: string
          intro: string | null
          lead: string | null
          product_ids: string[]
          published_at: string | null
          quote: string | null
          read_minutes: number | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          sort: number
          status: Database["public"]["Enums"]["publish_status"]
          steps: NonNullable<Json>
          tags: string[]
          title: string
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          body_md?: string
          bundle_slugs?: string[]
          card_image_url?: string | null
          created_at?: string
          featured?: boolean
          hero_image_url?: string | null
          id?: string
          intro?: string | null
          lead?: string | null
          product_ids?: string[]
          published_at?: string | null
          quote?: string | null
          read_minutes?: number | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sort?: number
          status?: Database["public"]["Enums"]["publish_status"]
          steps?: NonNullable<Json>
          tags?: string[]
          title: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          author?: string | null
          body_md?: string
          bundle_slugs?: string[]
          card_image_url?: string | null
          created_at?: string
          featured?: boolean
          hero_image_url?: string | null
          id?: string
          intro?: string | null
          lead?: string | null
          product_ids?: string[]
          published_at?: string | null
          quote?: string | null
          read_minutes?: number | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sort?: number
          status?: Database["public"]["Enums"]["publish_status"]
          steps?: NonNullable<Json>
          tags?: string[]
          title?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      layering_pairs: {
        Row: {
          note: string | null
          pairs_with: string
          product_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          note?: string | null
          pairs_with: string
          product_id: string
          sort?: number
        }
        Update: {
          note?: string | null
          pairs_with?: string
          product_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "layering_pairs_pairs_with_fkey"
            columns: ["pairs_with"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "layering_pairs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_cart_items: {
        Row: {
          cart_id: string | null
          created_at: string | null
          id: string
          product_id: string | null
          quantity: number
        }
        ComputedFields: never
        Insert: {
          cart_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          quantity: number
        }
        Update: {
          cart_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "legacy_carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "legacy_products"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_carts: {
        Row: {
          created_at: string | null
          id: string
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      legacy_categories: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      legacy_order_items: {
        Row: {
          created_at: string | null
          id: string
          order_id: string | null
          product_id: string | null
          quantity: number
          unit_price: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          quantity: number
          unit_price?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          quantity?: number
          unit_price?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "legacy_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "legacy_products"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_orders: {
        Row: {
          created_at: string | null
          id: string
          paystack_id: string | null
          shipping_address: Json | null
          status: string | null
          total_amount: number
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          paystack_id?: string | null
          shipping_address?: Json | null
          status?: string | null
          total_amount: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          paystack_id?: string | null
          shipping_address?: Json | null
          status?: string | null
          total_amount?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      legacy_products: {
        Row: {
          category_id: string | null
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          is_published: boolean | null
          name: string
          price: number
          slug: string
          stock: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          name: string
          price: number
          slug: string
          stock?: number | null
          updated_at?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          name?: string
          price?: number
          slug?: string
          stock?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "legacy_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_reviews: {
        Row: {
          comment: string | null
          created_at: string | null
          id: string
          product_id: string | null
          rating: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          rating?: number | null
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          rating?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "legacy_products"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          address: string | null
          id: string
          is_pickup_point: boolean
          name: string
          sells_in_store: boolean
          sort: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          id: string
          is_pickup_point?: boolean
          name: string
          sells_in_store?: boolean
          sort?: number
        }
        Update: {
          address?: string | null
          id?: string
          is_pickup_point?: boolean
          name?: string
          sells_in_store?: boolean
          sort?: number
        }
        Relationships: []
      }
      loyalty_ledger: {
        Row: {
          created_at: string
          id: number
          note: string | null
          order_id: string | null
          points: number
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          note?: string | null
          order_id?: string | null
          points: number
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          note?: string | null
          order_id?: string | null
          points?: number
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_ledger_order_fk"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          audience: string
          channels: Database["public"]["Enums"]["channel"][]
          email_enabled: boolean
          key: string
          marketing: boolean
          name: string
          phase: number
          sms_enabled: boolean
          subject: string | null
          updated_at: string
          whatsapp_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          audience?: string
          channels?: Database["public"]["Enums"]["channel"][]
          email_enabled?: boolean
          key: string
          marketing?: boolean
          name: string
          phase?: number
          sms_enabled?: boolean
          subject?: string | null
          updated_at?: string
          whatsapp_enabled?: boolean
        }
        Update: {
          audience?: string
          channels?: Database["public"]["Enums"]["channel"][]
          email_enabled?: boolean
          key?: string
          marketing?: boolean
          name?: string
          phase?: number
          sms_enabled?: boolean
          subject?: string | null
          updated_at?: string
          whatsapp_enabled?: boolean
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          confirmed_at: string | null
          created_at: string
          email: string
          id: string
          source: string | null
          status: string
          token: string
          topics: string[]
          unsubscribed_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          email: string
          id?: string
          source?: string | null
          status?: string
          token?: string
          topics?: string[]
          unsubscribed_at?: string | null
          user_id?: string | null
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          email?: string
          id?: string
          source?: string | null
          status?: string
          token?: string
          topics?: string[]
          unsubscribed_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      notification_outbox: {
        Row: {
          attempts: number
          channel: Database["public"]["Enums"]["channel"]
          created_at: string
          dedupe_key: string | null
          id: string
          last_error: string | null
          order_id: string | null
          payload: NonNullable<Json>
          provider_id: string | null
          send_after: string
          sent_at: string | null
          status: Database["public"]["Enums"]["outbox_status"]
          template: string
          to_address: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          channel: Database["public"]["Enums"]["channel"]
          created_at?: string
          dedupe_key?: string | null
          id?: string
          last_error?: string | null
          order_id?: string | null
          payload?: NonNullable<Json>
          provider_id?: string | null
          send_after?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["outbox_status"]
          template: string
          to_address: string
          user_id?: string | null
        }
        Update: {
          attempts?: number
          channel?: Database["public"]["Enums"]["channel"]
          created_at?: string
          dedupe_key?: string | null
          id?: string
          last_error?: string | null
          order_id?: string | null
          payload?: NonNullable<Json>
          provider_id?: string | null
          send_after?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["outbox_status"]
          template?: string
          to_address?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          active: boolean
          conditions: NonNullable<Json>
          created_at: string
          ends_at: string | null
          id: string
          min_order_ngn: number | null
          name: string
          starts_at: string | null
          type: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          conditions?: NonNullable<Json>
          created_at?: string
          ends_at?: string | null
          id?: string
          min_order_ngn?: number | null
          name: string
          starts_at?: string | null
          type: string
          value?: number | null
        }
        Update: {
          active?: boolean
          conditions?: NonNullable<Json>
          created_at?: string
          ends_at?: string | null
          id?: string
          min_order_ngn?: number | null
          name?: string
          starts_at?: string | null
          type?: string
          value?: number | null
        }
        Relationships: []
      }
      order_events: {
        Row: {
          actor_id: string | null
          actor_kind: string
          created_at: string
          from_status: Database["public"]["Enums"]["order_status"] | null
          id: number
          kind: string
          note: string | null
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"] | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_kind?: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          kind?: string
          note?: string | null
          order_id: string
          to_status?: Database["public"]["Enums"]["order_status"] | null
        }
        Update: {
          actor_id?: string | null
          actor_kind?: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          kind?: string
          note?: string | null
          order_id?: string
          to_status?: Database["public"]["Enums"]["order_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_lines: {
        Row: {
          batch_id: string | null
          bundle_id: string | null
          engraving: string | null
          id: string
          is_free_sample: boolean
          line_total_ngn: number
          list_unit_price_ngn: number | null
          name: string
          order_id: string
          parent_line_id: string | null
          product_slug: string | null
          qty: number
          qty_returned: number
          size_ml: number | null
          sku: string | null
          unit_price_ngn: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          bundle_id?: string | null
          engraving?: string | null
          id?: string
          is_free_sample?: boolean
          line_total_ngn: number
          list_unit_price_ngn?: number | null
          name: string
          order_id: string
          parent_line_id?: string | null
          product_slug?: string | null
          qty: number
          qty_returned?: number
          size_ml?: number | null
          sku?: string | null
          unit_price_ngn: number
          variant_id?: string | null
        }
        Update: {
          batch_id?: string | null
          bundle_id?: string | null
          engraving?: string | null
          id?: string
          is_free_sample?: boolean
          line_total_ngn?: number
          list_unit_price_ngn?: number | null
          name?: string
          order_id?: string
          parent_line_id?: string | null
          product_slug?: string | null
          qty?: number
          qty_returned?: number
          size_ml?: number | null
          sku?: string | null
          unit_price_ngn?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_lines_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_lines_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_lines_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_lines_parent_line_id_fkey"
            columns: ["parent_line_id"]
            isOneToOne: false
            referencedRelation: "order_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "order_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: Json | null
          cancel_reason: string | null
          cancelled_at: string | null
          cart_id: string | null
          created_at: string
          currency: string
          customer_note: string | null
          delivered_at: string | null
          delivery_date: string | null
          delivery_fee_ngn: number
          delivery_method: string
          delivery_window: string | null
          delivery_zone: string | null
          discount_code: string | null
          discount_ngn: number
          dispatched_at: string | null
          email: string
          expires_at: string | null
          extras_ngn: number
          first_name: string | null
          free_samples: string[]
          gift: NonNullable<Json>
          gift_card_ngn: number
          gift_wrap_ngn: number
          id: string
          last_name: string | null
          number: string
          packed_at: string | null
          packed_photo_path: string | null
          paid_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          payment_reference: string | null
          phone: string | null
          pick_list_printed_at: string | null
          placed_at: string
          sms_updates: boolean
          source: string
          staff_notes: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_ngn: number
          total_ngn: number
          updated_at: string
          user_id: string | null
          vat_included_ngn: number
          whatsapp_updates: boolean
        }
        ComputedFields: never
        Insert: {
          address?: Json | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cart_id?: string | null
          created_at?: string
          currency?: string
          customer_note?: string | null
          delivered_at?: string | null
          delivery_date?: string | null
          delivery_fee_ngn?: number
          delivery_method: string
          delivery_window?: string | null
          delivery_zone?: string | null
          discount_code?: string | null
          discount_ngn?: number
          dispatched_at?: string | null
          email: string
          expires_at?: string | null
          extras_ngn?: number
          first_name?: string | null
          free_samples?: string[]
          gift?: NonNullable<Json>
          gift_card_ngn?: number
          gift_wrap_ngn?: number
          id?: string
          last_name?: string | null
          number?: string
          packed_at?: string | null
          packed_photo_path?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_reference?: string | null
          phone?: string | null
          pick_list_printed_at?: string | null
          placed_at?: string
          sms_updates?: boolean
          source?: string
          staff_notes?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_ngn?: number
          total_ngn?: number
          updated_at?: string
          user_id?: string | null
          vat_included_ngn?: number
          whatsapp_updates?: boolean
        }
        Update: {
          address?: Json | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cart_id?: string | null
          created_at?: string
          currency?: string
          customer_note?: string | null
          delivered_at?: string | null
          delivery_date?: string | null
          delivery_fee_ngn?: number
          delivery_method?: string
          delivery_window?: string | null
          delivery_zone?: string | null
          discount_code?: string | null
          discount_ngn?: number
          dispatched_at?: string | null
          email?: string
          expires_at?: string | null
          extras_ngn?: number
          first_name?: string | null
          free_samples?: string[]
          gift?: NonNullable<Json>
          gift_card_ngn?: number
          gift_wrap_ngn?: number
          id?: string
          last_name?: string | null
          number?: string
          packed_at?: string | null
          packed_photo_path?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_reference?: string | null
          phone?: string | null
          pick_list_printed_at?: string | null
          placed_at?: string
          sms_updates?: boolean
          source?: string
          staff_notes?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_ngn?: number
          total_ngn?: number
          updated_at?: string
          user_id?: string | null
          vat_included_ngn?: number
          whatsapp_updates?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "orders_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
        ]
      }
      otp_attempts: {
        Row: {
          attempts: number
          code_sent_at: string
          email: string
          locked_until: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_sent_at?: string
          email: string
          locked_until?: string | null
        }
        Update: {
          attempts?: number
          code_sent_at?: string
          email?: string
          locked_until?: string | null
        }
        Relationships: []
      }
      pages: {
        Row: {
          body_md: string
          effective_date: string | null
          lead: string | null
          sections: NonNullable<Json>
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: Database["public"]["Enums"]["publish_status"]
          title: string
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          body_md?: string
          effective_date?: string | null
          lead?: string | null
          sections?: NonNullable<Json>
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: Database["public"]["Enums"]["publish_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          body_md?: string
          effective_date?: string | null
          lead?: string | null
          sections?: NonNullable<Json>
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["publish_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_ngn: number
          channel: string | null
          created_at: string
          fees_ngn: number | null
          gift_card_purchase_id: string | null
          id: string
          order_id: string | null
          provider: string
          raw: Json | null
          reference: string
          settled_at: string | null
          settlement_reference: string | null
          status: Database["public"]["Enums"]["payment_status"]
          transfer_account: Json | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_ngn: number
          channel?: string | null
          created_at?: string
          fees_ngn?: number | null
          gift_card_purchase_id?: string | null
          id?: string
          order_id?: string | null
          provider?: string
          raw?: Json | null
          reference: string
          settled_at?: string | null
          settlement_reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          transfer_account?: Json | null
          verified_at?: string | null
        }
        Update: {
          amount_ngn?: number
          channel?: string | null
          created_at?: string
          fees_ngn?: number | null
          gift_card_purchase_id?: string | null
          id?: string
          order_id?: string | null
          provider?: string
          raw?: Json | null
          reference?: string
          settled_at?: string | null
          settlement_reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          transfer_account?: Json | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_gift_card_fk"
            columns: ["gift_card_purchase_id"]
            isOneToOne: false
            referencedRelation: "gift_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      po_lines: {
        Row: {
          id: string
          landed_unit_cost_ngn: number | null
          po_id: string
          qty_ordered: number
          qty_received: number
          unit_cost: number
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          landed_unit_cost_ngn?: number | null
          po_id: string
          qty_ordered: number
          qty_received?: number
          unit_cost: number
          variant_id: string
        }
        Update: {
          id?: string
          landed_unit_cost_ngn?: number | null
          po_id?: string
          qty_ordered?: number
          qty_received?: number
          unit_cost?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "po_lines_po_id_fkey"
            columns: ["po_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "po_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "po_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      price_changes: {
        Row: {
          actor_id: string | null
          created_at: string
          id: number
          new_price_ngn: number | null
          new_sale_price_ngn: number | null
          old_price_ngn: number | null
          old_sale_price_ngn: number | null
          reason: string | null
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: never
          new_price_ngn?: number | null
          new_sale_price_ngn?: number | null
          old_price_ngn?: number | null
          old_sale_price_ngn?: number | null
          reason?: string | null
          variant_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: never
          new_price_ngn?: number | null
          new_sale_price_ngn?: number | null
          old_price_ngn?: number | null
          old_sale_price_ngn?: number | null
          reason?: string | null
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_changes_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "price_changes_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt: string | null
          created_at: string
          credit: string | null
          id: string
          is_primary: boolean
          product_id: string
          sort: number
          url: string
        }
        ComputedFields: never
        Insert: {
          alt?: string | null
          created_at?: string
          credit?: string | null
          id?: string
          is_primary?: boolean
          product_id: string
          sort?: number
          url: string
        }
        Update: {
          alt?: string | null
          created_at?: string
          credit?: string | null
          id?: string
          is_primary?: boolean
          product_id?: string
          sort?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      production_runs: {
        Row: {
          code: string
          created_at: string
          fill_date: string | null
          harvest_id: string | null
          id: string
          nafdac_number: string | null
          notes: string | null
          product_id: string
          stability_tested: boolean
          units: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          fill_date?: string | null
          harvest_id?: string | null
          id?: string
          nafdac_number?: string | null
          notes?: string | null
          product_id: string
          stability_tested?: boolean
          units?: number | null
        }
        Update: {
          code?: string
          created_at?: string
          fill_date?: string | null
          harvest_id?: string | null
          id?: string
          nafdac_number?: string | null
          notes?: string | null
          product_id?: string
          stability_tested?: boolean
          units?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "production_runs_harvest_id_fkey"
            columns: ["harvest_id"]
            isOneToOne: false
            referencedRelation: "harvests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_runs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          allergens: string | null
          bestseller_rank: number | null
          brand_slug: string
          collection: string | null
          concentration: string | null
          created_at: string
          data_source: string | null
          display_name: string | null
          family_id: string | null
          from_price_ngn: number | null
          harvest_id: string | null
          heat_note: string | null
          hook: string | null
          id: string
          ingredients: string | null
          intensity: number | null
          is_bestseller: boolean
          is_new: boolean
          key_notes: string[]
          layering_tip: string | null
          made_for: Database["public"]["Enums"]["made_for"]
          mood_words: string[]
          nafdac_number: string | null
          name: string
          nose: string | null
          notes: NonNullable<Json>
          notes_source: string | null
          number: string | null
          occasions: string[]
          official_url: string | null
          preorder: boolean
          price_source: string | null
          published_at: string | null
          rating_avg: number | null
          rating_count: number
          search_text: string | null
          seasons: string[]
          seo_description: string | null
          seo_title: string | null
          shelf: Database["public"]["Enums"]["shelf"]
          slug: string
          sourcing_on_request: boolean
          status: Database["public"]["Enums"]["publish_status"]
          story: string | null
          type: Database["public"]["Enums"]["product_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allergens?: string | null
          bestseller_rank?: number | null
          brand_slug: string
          collection?: string | null
          concentration?: string | null
          created_at?: string
          data_source?: string | null
          display_name?: string | null
          family_id?: string | null
          from_price_ngn?: number | null
          harvest_id?: string | null
          heat_note?: string | null
          hook?: string | null
          id?: string
          ingredients?: string | null
          intensity?: number | null
          is_bestseller?: boolean
          is_new?: boolean
          key_notes?: string[]
          layering_tip?: string | null
          made_for?: Database["public"]["Enums"]["made_for"]
          mood_words?: string[]
          nafdac_number?: string | null
          name: string
          nose?: string | null
          notes?: NonNullable<Json>
          notes_source?: string | null
          number?: string | null
          occasions?: string[]
          official_url?: string | null
          preorder?: boolean
          price_source?: string | null
          published_at?: string | null
          rating_avg?: number | null
          rating_count?: number
          search_text?: never
          seasons?: string[]
          seo_description?: string | null
          seo_title?: string | null
          shelf: Database["public"]["Enums"]["shelf"]
          slug: string
          sourcing_on_request?: boolean
          status?: Database["public"]["Enums"]["publish_status"]
          story?: string | null
          type?: Database["public"]["Enums"]["product_type"]
          updated_at?: string
        }
        Update: {
          allergens?: string | null
          bestseller_rank?: number | null
          brand_slug?: string
          collection?: string | null
          concentration?: string | null
          created_at?: string
          data_source?: string | null
          display_name?: string | null
          family_id?: string | null
          from_price_ngn?: number | null
          harvest_id?: string | null
          heat_note?: string | null
          hook?: string | null
          id?: string
          ingredients?: string | null
          intensity?: number | null
          is_bestseller?: boolean
          is_new?: boolean
          key_notes?: string[]
          layering_tip?: string | null
          made_for?: Database["public"]["Enums"]["made_for"]
          mood_words?: string[]
          nafdac_number?: string | null
          name?: string
          nose?: string | null
          notes?: NonNullable<Json>
          notes_source?: string | null
          number?: string | null
          occasions?: string[]
          official_url?: string | null
          preorder?: boolean
          price_source?: string | null
          published_at?: string | null
          rating_avg?: number | null
          rating_count?: number
          search_text?: never
          seasons?: string[]
          seo_description?: string | null
          seo_title?: string | null
          shelf?: Database["public"]["Enums"]["shelf"]
          slug?: string
          sourcing_on_request?: boolean
          status?: Database["public"]["Enums"]["publish_status"]
          story?: string | null
          type?: Database["public"]["Enums"]["product_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_slug_fkey"
            columns: ["brand_slug"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "products_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_harvest_id_fkey"
            columns: ["harvest_id"]
            isOneToOne: false
            referencedRelation: "harvests"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          birthday: string | null
          created_at: string
          customer_number: string | null
          deleted_at: string | null
          email: string | null
          first_name: string | null
          full_name: string | null
          id: string
          last_name: string | null
          loyalty_points: number
          marketing_consent: NonNullable<Json>
          name: string | null
          order_updates: NonNullable<Json>
          phone: string | null
          referral_code: string | null
          referred_by: string | null
          scent_profile: Json | null
          staff_notes: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          birthday?: string | null
          created_at?: string
          customer_number?: string | null
          deleted_at?: string | null
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          id: string
          last_name?: string | null
          loyalty_points?: number
          marketing_consent?: NonNullable<Json>
          name?: string | null
          order_updates?: NonNullable<Json>
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          scent_profile?: Json | null
          staff_notes?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          birthday?: string | null
          created_at?: string
          customer_number?: string | null
          deleted_at?: string | null
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          id?: string
          last_name?: string | null
          loyalty_points?: number
          marketing_consent?: NonNullable<Json>
          name?: string | null
          order_updates?: NonNullable<Json>
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          scent_profile?: Json | null
          staff_notes?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      purchase_orders: {
        Row: {
          clearing_ngn: number
          created_at: string
          created_by: string | null
          currency: string
          deposit_ngn: number
          duty_ngn: number
          expected_at: string | null
          freight_ngn: number
          fx_rate_to_ngn: number
          id: string
          notes: string | null
          number: string
          ordered_at: string | null
          other_costs_ngn: number
          received_at: string | null
          status: Database["public"]["Enums"]["po_status"]
          supplier_id: string
          tracking: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clearing_ngn?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          deposit_ngn?: number
          duty_ngn?: number
          expected_at?: string | null
          freight_ngn?: number
          fx_rate_to_ngn?: number
          id?: string
          notes?: string | null
          number: string
          ordered_at?: string | null
          other_costs_ngn?: number
          received_at?: string | null
          status?: Database["public"]["Enums"]["po_status"]
          supplier_id: string
          tracking?: string | null
          updated_at?: string
        }
        Update: {
          clearing_ngn?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          deposit_ngn?: number
          duty_ngn?: number
          expected_at?: string | null
          freight_ngn?: number
          fx_rate_to_ngn?: number
          id?: string
          notes?: string | null
          number?: string
          ordered_at?: string | null
          other_costs_ngn?: number
          received_at?: string | null
          status?: Database["public"]["Enums"]["po_status"]
          supplier_id?: string
          tracking?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          created_at: string
          first_order_id: string | null
          id: string
          referred_email: string | null
          referred_user_id: string | null
          referrer_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_order_id?: string | null
          id?: string
          referred_email?: string | null
          referred_user_id?: string | null
          referrer_id: string
          status?: string
        }
        Update: {
          created_at?: string
          first_order_id?: string | null
          id?: string
          referred_email?: string | null
          referred_user_id?: string | null
          referrer_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_order_fk"
            columns: ["first_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          amount_ngn: number
          created_at: string
          created_by: string | null
          destination: Database["public"]["Enums"]["refund_destination"]
          id: string
          order_id: string
          processed_at: string | null
          provider_reference: string | null
          reason: string | null
          return_id: string | null
          status: string
          store_credit_code: string | null
          working_days: number | null
        }
        ComputedFields: never
        Insert: {
          amount_ngn: number
          created_at?: string
          created_by?: string | null
          destination: Database["public"]["Enums"]["refund_destination"]
          id?: string
          order_id: string
          processed_at?: string | null
          provider_reference?: string | null
          reason?: string | null
          return_id?: string | null
          status?: string
          store_credit_code?: string | null
          working_days?: number | null
        }
        Update: {
          amount_ngn?: number
          created_at?: string
          created_by?: string | null
          destination?: Database["public"]["Enums"]["refund_destination"]
          id?: string
          order_id?: string
          processed_at?: string | null
          provider_reference?: string | null
          reason?: string | null
          return_id?: string | null
          status?: string
          store_credit_code?: string | null
          working_days?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "refunds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_return_fk"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "returns"
            referencedColumns: ["id"]
          },
        ]
      }
      return_events: {
        Row: {
          actor_id: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["return_status"] | null
          id: number
          note: string | null
          return_id: string
          to_status: Database["public"]["Enums"]["return_status"]
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["return_status"] | null
          id?: never
          note?: string | null
          return_id: string
          to_status: Database["public"]["Enums"]["return_status"]
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["return_status"] | null
          id?: never
          note?: string | null
          return_id?: string
          to_status?: Database["public"]["Enums"]["return_status"]
        }
        Relationships: [
          {
            foreignKeyName: "return_events_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "returns"
            referencedColumns: ["id"]
          },
        ]
      }
      return_lines: {
        Row: {
          id: string
          order_line_id: string
          qty: number
          return_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          order_line_id: string
          qty?: number
          return_id: string
        }
        Update: {
          id?: string
          order_line_id?: string
          qty?: number
          return_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "return_lines_order_line_id_fkey"
            columns: ["order_line_id"]
            isOneToOne: false
            referencedRelation: "order_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "return_lines_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "returns"
            referencedColumns: ["id"]
          },
        ]
      }
      return_photos: {
        Row: {
          created_at: string
          id: string
          return_id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          return_id: string
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          return_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "return_photos_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "returns"
            referencedColumns: ["id"]
          },
        ]
      }
      returns: {
        Row: {
          approved_at: string | null
          condition: string
          decision_note: string | null
          declined_at: string | null
          drop_off_by: string | null
          email: string | null
          handled_by: string | null
          id: string
          kind: string
          method: string
          method_fee_ngn: number
          number: string
          order_id: string
          outcome: string | null
          pickup_at: string | null
          reason: string
          reason_detail: string | null
          received_at: string | null
          received_check: Json | null
          refund_ngn: number | null
          refund_to: Database["public"]["Enums"]["refund_destination"]
          refunded_at: string | null
          requested_at: string
          status: Database["public"]["Enums"]["return_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          condition?: string
          decision_note?: string | null
          declined_at?: string | null
          drop_off_by?: string | null
          email?: string | null
          handled_by?: string | null
          id?: string
          kind?: string
          method?: string
          method_fee_ngn?: number
          number?: string
          order_id: string
          outcome?: string | null
          pickup_at?: string | null
          reason: string
          reason_detail?: string | null
          received_at?: string | null
          received_check?: Json | null
          refund_ngn?: number | null
          refund_to?: Database["public"]["Enums"]["refund_destination"]
          refunded_at?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["return_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          condition?: string
          decision_note?: string | null
          declined_at?: string | null
          drop_off_by?: string | null
          email?: string | null
          handled_by?: string | null
          id?: string
          kind?: string
          method?: string
          method_fee_ngn?: number
          number?: string
          order_id?: string
          outcome?: string | null
          pickup_at?: string | null
          reason?: string
          reason_detail?: string | null
          received_at?: string | null
          received_check?: Json | null
          refund_ngn?: number | null
          refund_to?: Database["public"]["Enums"]["refund_destination"]
          refunded_at?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["return_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "returns_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          author_name: string | null
          body: string | null
          created_at: string
          featured: boolean
          id: string
          longevity: string | null
          order_id: string | null
          product_id: string
          projection: string | null
          season: string | null
          staff_reply: string | null
          staff_reply_at: string | null
          stars: number
          status: Database["public"]["Enums"]["review_status"]
          title: string | null
          updated_at: string
          user_id: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          body?: string | null
          created_at?: string
          featured?: boolean
          id?: string
          longevity?: string | null
          order_id?: string | null
          product_id: string
          projection?: string | null
          season?: string | null
          staff_reply?: string | null
          staff_reply_at?: string | null
          stars: number
          status?: Database["public"]["Enums"]["review_status"]
          title?: string | null
          updated_at?: string
          user_id?: string | null
          verified?: boolean
        }
        Update: {
          author_name?: string | null
          body?: string | null
          created_at?: string
          featured?: boolean
          id?: string
          longevity?: string | null
          order_id?: string | null
          product_id?: string
          projection?: string | null
          season?: string | null
          staff_reply?: string | null
          staff_reply_at?: string | null
          stars?: number
          status?: Database["public"]["Enums"]["review_status"]
          title?: string | null
          updated_at?: string
          user_id?: string | null
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey1"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          id: number
          role_name: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          role_name: string
        }
        Update: {
          id?: number
          role_name?: string
        }
        Relationships: []
      }
      saved_replies: {
        Row: {
          body: string
          id: string
          sort: number
          title: string
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          id?: string
          sort?: number
          title: string
          topic?: string | null
        }
        Update: {
          body?: string
          id?: string
          sort?: number
          title?: string
          topic?: string | null
        }
        Relationships: []
      }
      settings: {
        Row: {
          description: string | null
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      sourcing_requests: {
        Row: {
          brand: string | null
          channel: Database["public"]["Enums"]["channel"] | null
          created_at: string
          demand_count: number
          email: string | null
          id: string
          notes: string | null
          phone: string | null
          po_id: string | null
          product_name: string
          size_ml: number | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          channel?: Database["public"]["Enums"]["channel"] | null
          created_at?: string
          demand_count?: number
          email?: string | null
          id?: string
          notes?: string | null
          phone?: string | null
          po_id?: string | null
          product_name: string
          size_ml?: number | null
          status?: string
          user_id?: string | null
        }
        Update: {
          brand?: string | null
          channel?: Database["public"]["Enums"]["channel"] | null
          created_at?: string
          demand_count?: number
          email?: string | null
          id?: string
          notes?: string | null
          phone?: string | null
          po_id?: string | null
          product_name?: string
          size_ml?: number | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sourcing_requests_po_id_fkey"
            columns: ["po_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_alerts: {
        Row: {
          channel: Database["public"]["Enums"]["channel"]
          created_at: string
          email: string | null
          id: string
          kind: string
          phone: string | null
          product_id: string
          sent_at: string | null
          status: string
          user_id: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: Database["public"]["Enums"]["channel"]
          created_at?: string
          email?: string | null
          id?: string
          kind?: string
          phone?: string | null
          product_id: string
          sent_at?: string | null
          status?: string
          user_id?: string | null
          variant_id?: string | null
        }
        Update: {
          channel?: Database["public"]["Enums"]["channel"]
          created_at?: string
          email?: string | null
          id?: string
          kind?: string
          phone?: string | null
          product_id?: string
          sent_at?: string | null
          status?: string
          user_id?: string | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_alerts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_alerts_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "stock_alerts_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_count_lines: {
        Row: {
          count_id: string
          counted: number | null
          expected: number
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          count_id: string
          counted?: number | null
          expected: number
          variant_id: string
        }
        Update: {
          count_id?: string
          counted?: number | null
          expected?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_count_lines_count_id_fkey"
            columns: ["count_id"]
            isOneToOne: false
            referencedRelation: "stock_counts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_count_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "stock_count_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_counts: {
        Row: {
          closed_at: string | null
          id: string
          location_id: string
          notes: string | null
          started_at: string
          started_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          id?: string
          location_id: string
          notes?: string | null
          started_at?: string
          started_by?: string | null
          status?: string
        }
        Update: {
          closed_at?: string | null
          id?: string
          location_id?: string
          notes?: string | null
          started_at?: string
          started_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_counts_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_levels: {
        Row: {
          location_id: string
          on_hand: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          location_id: string
          on_hand?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          location_id?: string
          on_hand?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_levels_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_levels_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "stock_levels_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          batch_id: string | null
          created_at: string
          id: number
          location_id: string
          note: string | null
          order_id: string | null
          po_id: string | null
          qty: number
          reason: Database["public"]["Enums"]["stock_reason"]
          return_id: string | null
          staff_id: string | null
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          created_at?: string
          id?: never
          location_id: string
          note?: string | null
          order_id?: string | null
          po_id?: string | null
          qty: number
          reason: Database["public"]["Enums"]["stock_reason"]
          return_id?: string | null
          staff_id?: string | null
          variant_id: string
        }
        Update: {
          batch_id?: string | null
          created_at?: string
          id?: never
          location_id?: string
          note?: string | null
          order_id?: string | null
          po_id?: string | null
          qty?: number
          reason?: Database["public"]["Enums"]["stock_reason"]
          return_id?: string | null
          staff_id?: string | null
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_order_fk"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_po_id_fkey"
            columns: ["po_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_return_fk"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "returns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "stock_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_reservations: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          order_id: string
          qty: number
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          order_id: string
          qty: number
          variant_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          order_id?: string
          qty?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_reservations_order_fk"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_reservations_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "stock_reservations_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_documents: {
        Row: {
          created_at: string
          id: string
          kind: string | null
          note: string | null
          storage_path: string
          supplier_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string | null
          note?: string | null
          storage_path: string
          supplier_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string | null
          note?: string | null
          storage_path?: string
          supplier_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_documents_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          brands_covered: string[]
          contact_name: string | null
          country: string | null
          created_at: string
          defect_rate: number | null
          email: string | null
          fill_rate: number | null
          id: string
          kind: string | null
          lead_time_days: number | null
          name: string
          notes: string | null
          phone: string | null
          rating: number | null
          status: string
          terms: string | null
          updated_at: string
          vetted_at: string | null
          vetting_notes: string | null
        }
        ComputedFields: never
        Insert: {
          brands_covered?: string[]
          contact_name?: string | null
          country?: string | null
          created_at?: string
          defect_rate?: number | null
          email?: string | null
          fill_rate?: number | null
          id?: string
          kind?: string | null
          lead_time_days?: number | null
          name: string
          notes?: string | null
          phone?: string | null
          rating?: number | null
          status?: string
          terms?: string | null
          updated_at?: string
          vetted_at?: string | null
          vetting_notes?: string | null
        }
        Update: {
          brands_covered?: string[]
          contact_name?: string | null
          country?: string | null
          created_at?: string
          defect_rate?: number | null
          email?: string | null
          fill_rate?: number | null
          id?: string
          kind?: string | null
          lead_time_days?: number | null
          name?: string
          notes?: string | null
          phone?: string | null
          rating?: number | null
          status?: string
          terms?: string | null
          updated_at?: string
          vetted_at?: string | null
          vetting_notes?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role_id: number
          user_id: string
        }
        Update: {
          id?: string
          role_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      variants: {
        Row: {
          barcode: string | null
          cost_ngn: number | null
          created_at: string
          id: string
          is_sample: boolean
          label: string | null
          list_currency: string | null
          list_price: number | null
          price_ngn: number
          product_id: string
          reorder_point: number
          sale_ends_at: string | null
          sale_price_ngn: number | null
          sale_starts_at: string | null
          size_ml: number | null
          sku: string
          sort: number
          status: Database["public"]["Enums"]["publish_status"]
          updated_at: string
          variant_price: number | null
        }
        ComputedFields: "variant_price"
        Insert: {
          barcode?: string | null
          cost_ngn?: number | null
          created_at?: string
          id?: string
          is_sample?: boolean
          label?: string | null
          list_currency?: string | null
          list_price?: number | null
          price_ngn: number
          product_id: string
          reorder_point?: number
          sale_ends_at?: string | null
          sale_price_ngn?: number | null
          sale_starts_at?: string | null
          size_ml?: number | null
          sku: string
          sort?: number
          status?: Database["public"]["Enums"]["publish_status"]
          updated_at?: string
        }
        Update: {
          barcode?: string | null
          cost_ngn?: number | null
          created_at?: string
          id?: string
          is_sample?: boolean
          label?: string | null
          list_currency?: string | null
          list_price?: number | null
          price_ngn?: number
          product_id?: string
          reorder_point?: number
          sale_ends_at?: string | null
          sale_price_ngn?: number | null
          sale_starts_at?: string | null
          size_ml?: number | null
          sku?: string
          sort?: number
          status?: Database["public"]["Enums"]["publish_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          created_at: string
          error: string | null
          event_key: string
          event_type: string | null
          id: number
          payload: NonNullable<Json>
          processed_at: string | null
          provider: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          event_key: string
          event_type?: string | null
          id?: never
          payload: NonNullable<Json>
          processed_at?: string | null
          provider: string
        }
        Update: {
          created_at?: string
          error?: string | null
          event_key?: string
          event_type?: string | null
          id?: never
          payload?: NonNullable<Json>
          processed_at?: string | null
          provider?: string
        }
        Relationships: []
      }
      wishlist_items: {
        Row: {
          created_at: string
          notify_back_in_stock: boolean
          notify_price_drop: boolean
          price_when_saved_ngn: number | null
          product_id: string
          user_id: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          notify_back_in_stock?: boolean
          notify_price_drop?: boolean
          price_when_saved_ngn?: number | null
          product_id: string
          user_id: string
          variant_id?: string | null
        }
        Update: {
          created_at?: string
          notify_back_in_stock?: boolean
          notify_price_drop?: boolean
          price_when_saved_ngn?: number | null
          product_id?: string
          user_id?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wishlist_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variant_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "wishlist_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      variant_availability: {
        Row: {
          available: number | null
          on_hand: number | null
          product_id: string | null
          reserved: number | null
          stock_status: Database["public"]["Enums"]["stock_status"] | null
          variant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      check_discount: {
        Args: {
          p_code: string
          p_email: string
          p_goods_ngn: number
          p_has_full_bottle: boolean
          p_user_id: string
        }
        Returns: Json
      }
      custom_access_token_hook: { Args: { event: Json }; Returns: Json }
      delivery_fee: {
        Args: { p_goods_ngn: number; p_method: string }
        Returns: number
      }
      enqueue_notification: {
        Args: {
          p_dedupe?: string
          p_email?: string
          p_order_id?: string
          p_payload: Json
          p_phone?: string
          p_send_after?: string
          p_sms_ok?: boolean
          p_template: string
          p_user_id?: string
          p_whatsapp_ok?: boolean
        }
        Returns: undefined
      }
      expire_unpaid_orders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      f_unaccent: { Args: { "": string }; Returns: string }
      get_user_role: { Args: { user_id: string }; Returns: string }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff: { Args: { allowed?: string[] }; Returns: boolean }
      link_guest_orders: { Args: { p_user_id: string }; Returns: number }
      mark_order_paid: {
        Args: {
          p_amount_ngn: number
          p_channel: string
          p_currency: string
          p_raw: Json
          p_reference: string
        }
        Returns: string
      }
      merge_guest_cart: {
        Args: { p_guest_token: string; p_user_id: string }
        Returns: string
      }
      notify_staff: {
        Args: { p_dedupe?: string; p_payload: Json; p_template: string }
        Returns: undefined
      }
      order_transition_allowed: {
        Args: {
          p_from: Database["public"]["Enums"]["order_status"]
          p_to: Database["public"]["Enums"]["order_status"]
        }
        Returns: boolean
      }
      place_order: {
        Args: {
          p_address: Json
          p_cart_id: string
          p_contact: Json
          p_delivery: Json
          p_payment_method: Database["public"]["Enums"]["payment_method"]
        }
        Returns: Json
      }
      price_cart_line: {
        Args: {
          l: Omit<
            Database["public"]["Tables"]["cart_lines"]["Row"],
            Database["public"]["Tables"]["cart_lines"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      quote_cart: {
        Args: { p_cart_id: string; p_delivery_method?: string }
        Returns: Json
      }
      request_return: {
        Args: {
          p_condition: string
          p_detail: string
          p_kind: string
          p_lines: Json
          p_method: string
          p_order_id: string
          p_reason: string
          p_refund_to: Database["public"]["Enums"]["refund_destination"]
          p_user_id: string
        }
        Returns: {
          approved_at: string | null
          condition: string
          decision_note: string | null
          declined_at: string | null
          drop_off_by: string | null
          email: string | null
          handled_by: string | null
          id: string
          kind: string
          method: string
          method_fee_ngn: number
          number: string
          order_id: string
          outcome: string | null
          pickup_at: string | null
          reason: string
          reason_detail: string | null
          received_at: string | null
          received_check: Json | null
          refund_ngn: number | null
          refund_to: Database["public"]["Enums"]["refund_destination"]
          refunded_at: string | null
          requested_at: string
          status: Database["public"]["Enums"]["return_status"]
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "returns"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      return_transition_allowed: {
        Args: {
          p_from: Database["public"]["Enums"]["return_status"]
          p_to: Database["public"]["Enums"]["return_status"]
        }
        Returns: boolean
      }
      search_products: {
        Args: { lim?: number; q: string }
        Returns: {
          product_id: string
          score: number
        }[]
      }
      set_staff_role: {
        Args: { p_role: string; p_user_id: string }
        Returns: undefined
      }
      setting: { Args: { k: string }; Returns: Json }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      slugify: { Args: { input: string }; Returns: string }
      staff_role: { Args: Record<PropertyKey, never>; Returns: string }
      supersede_unpaid_orders: { Args: { p_cart_id: string }; Returns: number }
      transition_order: {
        Args: {
          p_actor?: string
          p_actor_kind?: string
          p_note?: string
          p_order_id: string
          p_to: Database["public"]["Enums"]["order_status"]
        }
        Returns: {
          address: Json | null
          cancel_reason: string | null
          cancelled_at: string | null
          cart_id: string | null
          created_at: string
          currency: string
          customer_note: string | null
          delivered_at: string | null
          delivery_date: string | null
          delivery_fee_ngn: number
          delivery_method: string
          delivery_window: string | null
          delivery_zone: string | null
          discount_code: string | null
          discount_ngn: number
          dispatched_at: string | null
          email: string
          expires_at: string | null
          extras_ngn: number
          first_name: string | null
          free_samples: string[]
          gift: NonNullable<Json>
          gift_card_ngn: number
          gift_wrap_ngn: number
          id: string
          last_name: string | null
          number: string
          packed_at: string | null
          packed_photo_path: string | null
          paid_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          payment_reference: string | null
          phone: string | null
          pick_list_printed_at: string | null
          placed_at: string
          sms_updates: boolean
          source: string
          staff_notes: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal_ngn: number
          total_ngn: number
          updated_at: string
          user_id: string | null
          vat_included_ngn: number
          whatsapp_updates: boolean
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      transition_return: {
        Args: {
          p_actor: string
          p_note?: string
          p_return_id: string
          p_to: Database["public"]["Enums"]["return_status"]
        }
        Returns: {
          approved_at: string | null
          condition: string
          decision_note: string | null
          declined_at: string | null
          drop_off_by: string | null
          email: string | null
          handled_by: string | null
          id: string
          kind: string
          method: string
          method_fee_ngn: number
          number: string
          order_id: string
          outcome: string | null
          pickup_at: string | null
          reason: string
          reason_detail: string | null
          received_at: string | null
          received_check: Json | null
          refund_ngn: number | null
          refund_to: Database["public"]["Enums"]["refund_destination"]
          refunded_at: string | null
          requested_at: string
          status: Database["public"]["Enums"]["return_status"]
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "returns"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      variant_price: {
        Args: {
          v: Omit<
            Database["public"]["Tables"]["variants"]["Row"],
            Database["public"]["Tables"]["variants"]["ComputedFields"]
          >
        }
        Returns: number
      }
    }
    Enums: {
      batch_source: "purchase_order" | "production"
      booking_status:
        | "requested"
        | "confirmed"
        | "completed"
        | "cancelled"
        | "no_show"
      bundle_kind:
        | "layering"
        | "discovery_fixed"
        | "discovery_pick"
        | "gift_box"
        | "layering_pick"
      channel: "email" | "sms" | "whatsapp"
      discount_type:
        | "percent"
        | "fixed"
        | "free_delivery"
        | "discovery_credit"
        | "first_order"
        | "store_credit"
        | "referral"
      gift_card_status:
        | "scheduled"
        | "active"
        | "used"
        | "expired"
        | "cancelled"
      made_for: "everyone" | "women" | "men"
      order_status:
        | "awaiting_payment"
        | "paid"
        | "packed"
        | "ready_to_collect"
        | "with_rider"
        | "delivered"
        | "cancelled"
        | "return_requested"
        | "returned"
        | "refunded"
      outbox_status: "queued" | "sent" | "failed" | "skipped"
      payment_method:
        | "card"
        | "bank_transfer"
        | "ussd"
        | "wallet"
        | "pay_later"
        | "pay_on_delivery"
        | "gift_card"
        | "store_credit"
      payment_status:
        | "pending"
        | "success"
        | "failed"
        | "abandoned"
        | "reversed"
      po_status:
        | "draft"
        | "sent"
        | "paid"
        | "in_transit"
        | "received"
        | "cancelled"
      product_type:
        | "perfume"
        | "body_mist"
        | "hair_mist"
        | "sample"
        | "set"
        | "gift_box"
      publish_status: "draft" | "published" | "archived"
      refund_destination:
        | "card"
        | "store_credit"
        | "original_method"
        | "bank_transfer"
      return_status:
        | "requested"
        | "approved"
        | "declined"
        | "received"
        | "refunded"
        | "written_off"
      review_status: "pending" | "published" | "hidden"
      shelf: "own" | "designer"
      stock_reason:
        | "received"
        | "sold"
        | "returned"
        | "damaged"
        | "tester"
        | "decanted"
        | "transferred"
        | "count"
        | "reserved_release"
      stock_status: "in_stock" | "low_stock" | "sold_out"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      batch_source: ["purchase_order", "production"],
      booking_status: [
        "requested",
        "confirmed",
        "completed",
        "cancelled",
        "no_show",
      ],
      bundle_kind: [
        "layering",
        "discovery_fixed",
        "discovery_pick",
        "gift_box",
        "layering_pick",
      ],
      channel: ["email", "sms", "whatsapp"],
      discount_type: [
        "percent",
        "fixed",
        "free_delivery",
        "discovery_credit",
        "first_order",
        "store_credit",
        "referral",
      ],
      gift_card_status: ["scheduled", "active", "used", "expired", "cancelled"],
      made_for: ["everyone", "women", "men"],
      order_status: [
        "awaiting_payment",
        "paid",
        "packed",
        "ready_to_collect",
        "with_rider",
        "delivered",
        "cancelled",
        "return_requested",
        "returned",
        "refunded",
      ],
      outbox_status: ["queued", "sent", "failed", "skipped"],
      payment_method: [
        "card",
        "bank_transfer",
        "ussd",
        "wallet",
        "pay_later",
        "pay_on_delivery",
        "gift_card",
        "store_credit",
      ],
      payment_status: ["pending", "success", "failed", "abandoned", "reversed"],
      po_status: [
        "draft",
        "sent",
        "paid",
        "in_transit",
        "received",
        "cancelled",
      ],
      product_type: [
        "perfume",
        "body_mist",
        "hair_mist",
        "sample",
        "set",
        "gift_box",
      ],
      publish_status: ["draft", "published", "archived"],
      refund_destination: [
        "card",
        "store_credit",
        "original_method",
        "bank_transfer",
      ],
      return_status: [
        "requested",
        "approved",
        "declined",
        "received",
        "refunded",
        "written_off",
      ],
      review_status: ["pending", "published", "hidden"],
      shelf: ["own", "designer"],
      stock_reason: [
        "received",
        "sold",
        "returned",
        "damaged",
        "tester",
        "decanted",
        "transferred",
        "count",
        "reserved_release",
      ],
      stock_status: ["in_stock", "low_stock", "sold_out"],
    },
  },
} as const

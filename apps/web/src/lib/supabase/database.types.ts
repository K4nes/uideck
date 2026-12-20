export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      libraries: {
        Row: {
          id: string;
          user_id: string;
          url: string;
          domain: string;
          name: string;
          screenshot_url: string | null;
          pricing: "free" | "paid";
          stack: string[];
          categories: string[];
          search_keywords: string[];
          personal_note: string | null;
          enrichment_status: "pending" | "ready" | "failed";
          enrichment_meta: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          url: string;
          domain: string;
          name: string;
          screenshot_url?: string | null;
          pricing?: "free" | "paid";
          stack?: string[];
          categories?: string[];
          search_keywords?: string[];
          personal_note?: string | null;
          enrichment_status?: "pending" | "ready" | "failed";
          enrichment_meta?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          url?: string;
          domain?: string;
          name?: string;
          screenshot_url?: string | null;
          pricing?: "free" | "paid";
          stack?: string[];
          categories?: string[];
          search_keywords?: string[];
          personal_note?: string | null;
          enrichment_status?: "pending" | "ready" | "failed";
          enrichment_meta?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      collections: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          slug: string;
          is_public: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          slug: string;
          is_public?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          slug?: string;
          is_public?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      collection_libraries: {
        Row: {
          collection_id: string;
          library_id: string;
          added_at: string;
        };
        Insert: {
          collection_id: string;
          library_id: string;
          added_at?: string;
        };
        Update: {
          collection_id?: string;
          library_id?: string;
          added_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collection_libraries_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "collection_libraries_library_id_fkey";
            columns: ["library_id"];
            isOneToOne: false;
            referencedRelation: "libraries";
            referencedColumns: ["id"];
          },
        ];
      };
      extension_tokens: {
        Row: {
          id: string;
          user_id: string;
          token_hash: string;
          label: string;
          scopes: string[];
          last_used_at: string | null;
          revoked_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          token_hash: string;
          label: string;
          scopes?: string[];
          last_used_at?: string | null;
          revoked_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          token_hash?: string;
          label?: string;
          scopes?: string[];
          last_used_at?: string | null;
          revoked_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_public_collection: {
        Args: {
          p_username: string;
          p_slug: string;
        };
        Returns: Json | null;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

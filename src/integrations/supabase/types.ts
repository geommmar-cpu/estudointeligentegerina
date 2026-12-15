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
      ai_access_state: {
        Row: {
          blocked: boolean
          reason: string | null
          status: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          blocked?: boolean
          reason?: string | null
          status?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          blocked?: boolean
          reason?: string | null
          status?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      attempts: {
        Row: {
          chosen: string
          correct: boolean | null
          created_at: string
          id: string
          question_id: string
          user_id: string
        }
        Insert: {
          chosen: string
          correct?: boolean | null
          created_at?: string
          id?: string
          question_id: string
          user_id?: string
        }
        Update: {
          chosen?: string
          correct?: boolean | null
          created_at?: string
          id?: string
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      error_notebook: {
        Row: {
          added_at: string
          question_id: string
          user_id: string
        }
        Insert: {
          added_at?: string
          question_id: string
          user_id?: string
        }
        Update: {
          added_at?: string
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "error_notebook_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      flashcard_search_hits: {
        Row: {
          created_at: string
          id: string
          level: string
          question_id: string
          reason: string
          score: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          level: string
          question_id: string
          reason?: string
          score?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          level?: string
          question_id?: string
          reason?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcard_search_hits_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      flashcards: {
        Row: {
          analysis: Json | null
          back: string
          collection: string
          created_at: string
          front: string
          id: string
          subject: string
          subtopic: string
          topic: string
          user_id: string
        }
        Insert: {
          analysis?: Json | null
          back: string
          collection?: string
          created_at?: string
          front: string
          id?: string
          subject: string
          subtopic?: string
          topic?: string
          user_id?: string
        }
        Update: {
          analysis?: Json | null
          back?: string
          collection?: string
          created_at?: string
          front?: string
          id?: string
          subject?: string
          subtopic?: string
          topic?: string
          user_id?: string
        }
        Relationships: []
      }
      pdf_imports: {
        Row: {
          answer_keys: Json
          created_at: string
          drafts: Json
          duplicates: number
          error: string | null
          id: string
          imported: number
          name: string
          pages: number
          path: string
          processed_pages: number
          rejected: number
          status: string
          user_id: string
        }
        Insert: {
          answer_keys?: Json
          created_at?: string
          drafts?: Json
          duplicates?: number
          error?: string | null
          id?: string
          imported?: number
          name: string
          pages?: number
          path: string
          processed_pages?: number
          rejected?: number
          status?: string
          user_id?: string
        }
        Update: {
          answer_keys?: Json
          created_at?: string
          drafts?: Json
          duplicates?: number
          error?: string | null
          id?: string
          imported?: number
          name?: string
          pages?: number
          path?: string
          processed_pages?: number
          rejected?: number
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      question_keys: {
        Row: {
          answer: string | null
          comment: string | null
          question_id: string
          user_id: string
        }
        Insert: {
          answer?: string | null
          comment?: string | null
          question_id: string
          user_id?: string
        }
        Update: {
          answer?: string | null
          comment?: string | null
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_keys_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      question_explanations: {
        Row: {
          chosen: string
          created_at: string
          explanation: string
          id: string
          question_id: string
          source_attempt_id: string | null
          updated_at: string
          user_id: string
          visual: Json | null
        }
        Insert: {
          chosen: string
          created_at?: string
          explanation: string
          id?: string
          question_id: string
          source_attempt_id?: string | null
          updated_at?: string
          user_id?: string
          visual?: Json | null
        }
        Update: {
          chosen?: string
          created_at?: string
          explanation?: string
          id?: string
          question_id?: string
          source_attempt_id?: string | null
          updated_at?: string
          user_id?: string
          visual?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "question_explanations_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_explanations_source_attempt_id_fkey"
            columns: ["source_attempt_id"]
            isOneToOne: false
            referencedRelation: "attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      question_vectors: {
        Row: {
          content: string
          embedding: string
          id: string
          question_id: string
          user_id: string
        }
        Insert: {
          content: string
          embedding: string
          id?: string
          question_id: string
          user_id?: string
        }
        Update: {
          content?: string
          embedding?: string
          id?: string
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_vectors_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          alternatives: Json
          board: string
          created_at: string
          difficulty: string
          favorite: boolean
          fingerprint: string
          has_answer: boolean
          id: string
          import_id: string
          number: string
          organization: string
          page: number
          position: string
          statement: string
          subject: string
          subtopic: string
          topic: string
          user_id: string
          year: number | null
        }
        Insert: {
          alternatives: Json
          board?: string
          created_at?: string
          difficulty?: string
          favorite?: boolean
          fingerprint: string
          has_answer?: boolean
          id?: string
          import_id: string
          number?: string
          organization?: string
          page?: number
          position?: string
          statement: string
          subject?: string
          subtopic?: string
          topic?: string
          user_id?: string
          year?: number | null
        }
        Update: {
          alternatives?: Json
          board?: string
          created_at?: string
          difficulty?: string
          favorite?: boolean
          fingerprint?: string
          has_answer?: boolean
          id?: string
          import_id?: string
          number?: string
          organization?: string
          page?: number
          position?: string
          statement?: string
          subject?: string
          subtopic?: string
          topic?: string
          user_id?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "questions_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "pdf_imports"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      answer_study_question: {
        Args: { q_id: string; selected: string }
        Returns: Json
      }
      match_study_questions: {
        Args: { match_count?: number; query_embedding: string }
        Returns: {
          question_id: string
          similarity: number
        }[]
      }
      store_study_key: {
        Args: { key_answer: string; key_comment: string; q_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const

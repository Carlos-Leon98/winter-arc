
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "arcs": {
                  Row: {
                    "closed_at": string | null,"closure_summary": Json | null,"created_at": string,"duration_days": number,"end_date": string | null,"final_rank": string | null,"id": string,"kept_commitment_ids": (string)[] | null,"reflection": string | null,"start_date": string,"status": Database["public"]['Enums']["arc_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"closure_summary"?: Json | null,"created_at"?: string,"duration_days": number,"end_date"?: never,"final_rank"?: string | null,"id"?: string,"kept_commitment_ids"?: (string)[] | null,"reflection"?: string | null,"start_date": string,"status"?: Database["public"]['Enums']["arc_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "closed_at"?: string | null,"closure_summary"?: Json | null,"created_at"?: string,"duration_days"?: number,"end_date"?: never,"final_rank"?: string | null,"id"?: string,"kept_commitment_ids"?: (string)[] | null,"reflection"?: string | null,"start_date"?: string,"status"?: Database["public"]['Enums']["arc_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"commitment_schedules": {
                  Row: {
                    "commitment_id": string,"created_at": string,"days_of_week": (number)[],"effective_from": string,"effective_to": string | null,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "commitment_id": string,"created_at"?: string,"days_of_week": (number)[],"effective_from": string,"effective_to"?: string | null,"id"?: string,"user_id": string
                  }
                  Update: {
                    "commitment_id"?: string,"created_at"?: string,"days_of_week"?: (number)[],"effective_from"?: string,"effective_to"?: string | null,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "commitment_schedules_commitment_id_fkey"
      columns: ["commitment_id"]
isOneToOne: false
      referencedRelation: "commitments"
      referencedColumns: ["id"]
    }
                  ]
                },"commitments": {
                  Row: {
                    "arc_id": string,"category": string,"created_at": string,"id": string,"name": string,"recipe_id": string | null,"routine_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arc_id": string,"category": string,"created_at"?: string,"id"?: string,"name": string,"recipe_id"?: string | null,"routine_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "arc_id"?: string,"category"?: string,"created_at"?: string,"id"?: string,"name"?: string,"recipe_id"?: string | null,"routine_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "commitments_arc_id_fkey"
      columns: ["arc_id"]
isOneToOne: false
      referencedRelation: "arcs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "commitments_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipe_library"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "commitments_routine_id_fkey"
      columns: ["routine_id"]
isOneToOne: false
      referencedRelation: "routines"
      referencedColumns: ["id"]
    }
                  ]
                },"counter_entries": {
                  Row: {
                    "counter_id": string,"entry_date": string,"id": string,"updated_at": string,"user_id": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "counter_id": string,"entry_date": string,"id"?: string,"updated_at"?: string,"user_id": string,"value"?: number
                  }
                  Update: {
                    "counter_id"?: string,"entry_date"?: string,"id"?: string,"updated_at"?: string,"user_id"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "counter_entries_counter_id_fkey"
      columns: ["counter_id"]
isOneToOne: false
      referencedRelation: "counters"
      referencedColumns: ["id"]
    }
                  ]
                },"counters": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"daily_target": number | null,"id": string,"name": string,"unit": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"daily_target"?: number | null,"id"?: string,"name": string,"unit"?: string | null,"user_id": string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"daily_target"?: number | null,"id"?: string,"name"?: string,"unit"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"exercise_library": {
                  Row: {
                    "category": string,"created_at": string,"equipment": string | null,"id": string,"image_urls": (string)[],"instructions": (string)[],"level": string | null,"name": string,"primary_muscles": (string)[],"secondary_muscles": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"equipment"?: string | null,"id": string,"image_urls"?: (string)[],"instructions"?: (string)[],"level"?: string | null,"name": string,"primary_muscles"?: (string)[],"secondary_muscles"?: (string)[]
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"equipment"?: string | null,"id"?: string,"image_urls"?: (string)[],"instructions"?: (string)[],"level"?: string | null,"name"?: string,"primary_muscles"?: (string)[],"secondary_muscles"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                },"lockin_profiles": {
                  Row: {
                    "created_at": string,"duration_minutes": number,"id": string,"name": string,"sort_order": number,"spotify_link": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"duration_minutes": number,"id"?: string,"name": string,"sort_order"?: number,"spotify_link"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"duration_minutes"?: number,"id"?: string,"name"?: string,"sort_order"?: number,"spotify_link"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"lockin_sessions": {
                  Row: {
                    "arc_id": string | null,"created_at": string,"ended_at": string | null,"focus_minutes": number | null,"id": string,"mission_id": string | null,"mission_marked_complete": boolean,"paused_at": string | null,"planned_end_at": string,"planned_minutes": number,"profile_name": string | null,"remaining_seconds_at_pause": number | null,"spotify_link": string | null,"started_at": string,"status": Database["public"]['Enums']["lockin_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arc_id"?: string | null,"created_at"?: string,"ended_at"?: string | null,"focus_minutes"?: number | null,"id"?: string,"mission_id"?: string | null,"mission_marked_complete"?: boolean,"paused_at"?: string | null,"planned_end_at": string,"planned_minutes": number,"profile_name"?: string | null,"remaining_seconds_at_pause"?: number | null,"spotify_link"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["lockin_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "arc_id"?: string | null,"created_at"?: string,"ended_at"?: string | null,"focus_minutes"?: number | null,"id"?: string,"mission_id"?: string | null,"mission_marked_complete"?: boolean,"paused_at"?: string | null,"planned_end_at"?: string,"planned_minutes"?: number,"profile_name"?: string | null,"remaining_seconds_at_pause"?: number | null,"spotify_link"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["lockin_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lockin_sessions_arc_id_fkey"
      columns: ["arc_id"]
isOneToOne: false
      referencedRelation: "arcs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lockin_sessions_mission_id_fkey"
      columns: ["mission_id"]
isOneToOne: false
      referencedRelation: "missions"
      referencedColumns: ["id"]
    }
                  ]
                },"missions": {
                  Row: {
                    "arc_id": string,"commitment_id": string,"completed_at": string | null,"created_at": string,"id": string,"mission_date": string,"schedule_version_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arc_id": string,"commitment_id": string,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"mission_date": string,"schedule_version_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "arc_id"?: string,"commitment_id"?: string,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"mission_date"?: string,"schedule_version_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "missions_arc_id_fkey"
      columns: ["arc_id"]
isOneToOne: false
      referencedRelation: "arcs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "missions_commitment_id_fkey"
      columns: ["commitment_id"]
isOneToOne: false
      referencedRelation: "commitments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "missions_schedule_version_id_fkey"
      columns: ["schedule_version_id"]
isOneToOne: false
      referencedRelation: "commitment_schedules"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_library": {
                  Row: {
                    "area": string | null,"category": string | null,"created_at": string,"id": string,"image_url": string | null,"ingredients": NonNullable<Json>,"instructions": string | null,"name": string,"tags": (string)[],"youtube_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "area"?: string | null,"category"?: string | null,"created_at"?: string,"id": string,"image_url"?: string | null,"ingredients"?: NonNullable<Json>,"instructions"?: string | null,"name": string,"tags"?: (string)[],"youtube_url"?: string | null
                  }
                  Update: {
                    "area"?: string | null,"category"?: string | null,"created_at"?: string,"id"?: string,"image_url"?: string | null,"ingredients"?: NonNullable<Json>,"instructions"?: string | null,"name"?: string,"tags"?: (string)[],"youtube_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"routine_exercises": {
                  Row: {
                    "created_at": string,"exercise_id": string,"id": string,"notes": string | null,"reps": string | null,"routine_id": string,"sets": number | null,"sort_order": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exercise_id": string,"id"?: string,"notes"?: string | null,"reps"?: string | null,"routine_id": string,"sets"?: number | null,"sort_order"?: number,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"exercise_id"?: string,"id"?: string,"notes"?: string | null,"reps"?: string | null,"routine_id"?: string,"sets"?: number | null,"sort_order"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "routine_exercises_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercise_library"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "routine_exercises_routine_id_fkey"
      columns: ["routine_id"]
isOneToOne: false
      referencedRelation: "routines"
      referencedColumns: ["id"]
    }
                  ]
                },"routines": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tips_library": {
                  Row: {
                    "category": string,"created_at": string,"id": string,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"id"?: string,"text": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"id"?: string,"text"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_trophies": {
                  Row: {
                    "arc_id": string | null,"id": string,"trophy_key": string,"unlocked_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arc_id"?: string | null,"id"?: string,"trophy_key": string,"unlocked_at"?: string,"user_id": string
                  }
                  Update: {
                    "arc_id"?: string | null,"id"?: string,"trophy_key"?: string,"unlocked_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_trophies_arc_id_fkey"
      columns: ["arc_id"]
isOneToOne: false
      referencedRelation: "arcs"
      referencedColumns: ["id"]
    }
                  ]
                },"weekly_notes": {
                  Row: {
                    "arc_id": string,"created_at": string,"id": string,"note": string,"updated_at": string,"user_id": string,"week_start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arc_id": string,"created_at"?: string,"id"?: string,"note"?: string,"updated_at"?: string,"user_id": string,"week_start_date": string
                  }
                  Update: {
                    "arc_id"?: string,"created_at"?: string,"id"?: string,"note"?: string,"updated_at"?: string,"user_id"?: string,"week_start_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "weekly_notes_arc_id_fkey"
      columns: ["arc_id"]
isOneToOne: false
      referencedRelation: "arcs"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "assert_arc_owner":
{ Args: { "p_arc_id": string,"p_user_id": string }; Returns: undefined
                           },
"assert_commitment_owner":
{ Args: { "p_commitment_id": string,"p_user_id": string }; Returns: undefined
                           },
"assert_mission_owner":
{ Args: { "p_mission_id": string,"p_user_id": string }; Returns: undefined
                           },
"increment_counter_today":
{ Args: { "p_counter_id": string,"p_delta": number }; Returns: number
                           }
          }
          Enums: {
            "arc_status": "active"|"closed","lockin_status": "active"|"paused"|"completed"|"cancelled"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "arc_status": ["active", "closed"],"lockin_status": ["active", "paused", "completed", "cancelled"]
          }
        }
} as const

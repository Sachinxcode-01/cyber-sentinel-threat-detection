export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type SupportedLanguage = 'en' | 'hi';

export interface ProfileRow {
  id: string;
  full_name: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserPreferencesRow {
  user_id: string;
  preferred_language: SupportedLanguage;
  reduced_motion: boolean;
  notifications_enabled: boolean;
  external_reputation_consent: boolean;
  created_at: string;
  updated_at: string;
}

export interface ScanHistoryRow {
  id: string;
  user_id: string;
  scan_id: string;
  input_type: 'text' | 'url' | 'apk' | 'mixed';
  risk_score: number;
  risk_level: 'low' | 'caution' | 'suspicious' | 'high' | 'critical';
  categories: string[];
  findings_count: number;
  analyzed_content_preview: string;
  summary_payload: Json;
  analyzed_at: string;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          full_name?: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_preferences: {
        Row: UserPreferencesRow;
        Insert: {
          user_id: string;
          preferred_language?: SupportedLanguage;
          reduced_motion?: boolean;
          notifications_enabled?: boolean;
          external_reputation_consent?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          preferred_language?: SupportedLanguage;
          reduced_motion?: boolean;
          notifications_enabled?: boolean;
          external_reputation_consent?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      scan_history: {
        Row: ScanHistoryRow;
        Insert: {
          id?: string;
          user_id?: string;
          scan_id: string;
          input_type: 'text' | 'url' | 'apk' | 'mixed';
          risk_score: number;
          risk_level: 'low' | 'caution' | 'suspicious' | 'high' | 'critical';
          categories?: string[];
          findings_count?: number;
          analyzed_content_preview: string;
          summary_payload?: Json;
          analyzed_at?: string;
          created_at?: string;
        };
        Update: {
          risk_score?: number;
          risk_level?: 'low' | 'caution' | 'suspicious' | 'high' | 'critical';
          categories?: string[];
          findings_count?: number;
          analyzed_content_preview?: string;
          summary_payload?: Json;
          analyzed_at?: string;
        };
        Relationships: [];
      };
    };
  };
}

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      announcement_reads: {
        Row: {
          announcement_id: string;
          okundu_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          announcement_id: string;
          okundu_at?: string;
          user_id: string;
        };
        Update: {
          announcement_id?: string;
          okundu_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'announcement_reads_announcement_id_fkey';
            columns: ['announcement_id'];
            isOneToOne: false;
            referencedRelation: 'announcements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'announcement_reads_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      announcements: {
        Row: {
          baslik: string;
          building_id: string;
          created_at: string;
          foto_url: string | null;
          hedef_unit_ids: string[] | null;
          id: string;
          kaldirildi_at: string | null;
          metin: string;
          onemli: boolean;
          push_gonderildi_at: string | null;
          yazar: string | null;
          yazar_ad: string;
        };
        ComputedFields: never;
        Insert: {
          baslik: string;
          building_id: string;
          created_at?: string;
          foto_url?: string | null;
          hedef_unit_ids?: string[] | null;
          id?: string;
          kaldirildi_at?: string | null;
          metin?: string;
          onemli?: boolean;
          push_gonderildi_at?: string | null;
          yazar?: string | null;
          yazar_ad?: string;
        };
        Update: {
          baslik?: string;
          building_id?: string;
          created_at?: string;
          foto_url?: string | null;
          hedef_unit_ids?: string[] | null;
          id?: string;
          kaldirildi_at?: string | null;
          metin?: string;
          onemli?: boolean;
          push_gonderildi_at?: string | null;
          yazar?: string | null;
          yazar_ad?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'announcements_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'announcements_yazar_fkey';
            columns: ['yazar'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_log: {
        Row: {
          building_id: string | null;
          id: number;
          kayit_id: string | null;
          kim: string | null;
          ne: string;
          onceki: Json | null;
          sonraki: Json | null;
          tablo: string;
          zaman: string;
        };
        ComputedFields: never;
        Insert: {
          building_id?: string | null;
          id?: never;
          kayit_id?: string | null;
          kim?: string | null;
          ne: string;
          onceki?: Json | null;
          sonraki?: Json | null;
          tablo: string;
          zaman?: string;
        };
        Update: {
          building_id?: string | null;
          id?: never;
          kayit_id?: string | null;
          kim?: string | null;
          ne?: string;
          onceki?: Json | null;
          sonraki?: Json | null;
          tablo?: string;
          zaman?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_log_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'audit_log_kim_fkey';
            columns: ['kim'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      blocks: {
        Row: {
          blocked: string;
          blocker: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked: string;
          blocker: string;
          created_at?: string;
        };
        Update: {
          blocked?: string;
          blocker?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'blocks_blocked_fkey';
            columns: ['blocked'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blocks_blocker_fkey';
            columns: ['blocker'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      buildings: {
        Row: {
          ad: string;
          adres: string | null;
          aylik_rapor_acik: boolean;
          created_at: string;
          hatirlatma_acik: boolean;
          iban: string | null;
          iban_alici: string | null;
          id: string;
          is_demo: boolean;
          logo_url: string | null;
          olusturan: string | null;
          otomatik_aidat: boolean;
          sakin_kasa_gorur: boolean;
          son_odeme_gunu: number;
          varsayilan_aidat: number;
        };
        ComputedFields: never;
        Insert: {
          ad: string;
          adres?: string | null;
          aylik_rapor_acik?: boolean;
          created_at?: string;
          hatirlatma_acik?: boolean;
          iban?: string | null;
          iban_alici?: string | null;
          id?: string;
          is_demo?: boolean;
          logo_url?: string | null;
          olusturan?: string | null;
          otomatik_aidat?: boolean;
          sakin_kasa_gorur?: boolean;
          son_odeme_gunu?: number;
          varsayilan_aidat?: number;
        };
        Update: {
          ad?: string;
          adres?: string | null;
          aylik_rapor_acik?: boolean;
          created_at?: string;
          hatirlatma_acik?: boolean;
          iban?: string | null;
          iban_alici?: string | null;
          id?: string;
          is_demo?: boolean;
          logo_url?: string | null;
          olusturan?: string | null;
          otomatik_aidat?: boolean;
          sakin_kasa_gorur?: boolean;
          son_odeme_gunu?: number;
          varsayilan_aidat?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'buildings_olusturan_fkey';
            columns: ['olusturan'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      charge_runs: {
        Row: {
          building_id: string;
          created_at: string;
          donem: string;
          olusturan: string | null;
          otomatik: boolean;
        };
        ComputedFields: never;
        Insert: {
          building_id: string;
          created_at?: string;
          donem: string;
          olusturan?: string | null;
          otomatik?: boolean;
        };
        Update: {
          building_id?: string;
          created_at?: string;
          donem?: string;
          olusturan?: string | null;
          otomatik?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'charge_runs_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'charge_runs_olusturan_fkey';
            columns: ['olusturan'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      charges: {
        Row: {
          aciklama: string | null;
          building_id: string;
          created_at: string;
          donem: string;
          id: string;
          iptal_at: string | null;
          olusturan: string | null;
          son_odeme: string;
          tip: Database['public']['Enums']['charge_type'];
          tutar: number;
          unit_id: string;
        };
        ComputedFields: never;
        Insert: {
          aciklama?: string | null;
          building_id: string;
          created_at?: string;
          donem: string;
          id?: string;
          iptal_at?: string | null;
          olusturan?: string | null;
          son_odeme: string;
          tip: Database['public']['Enums']['charge_type'];
          tutar: number;
          unit_id: string;
        };
        Update: {
          aciklama?: string | null;
          building_id?: string;
          created_at?: string;
          donem?: string;
          id?: string;
          iptal_at?: string | null;
          olusturan?: string | null;
          son_odeme?: string;
          tip?: Database['public']['Enums']['charge_type'];
          tutar?: number;
          unit_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'charges_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'charges_olusturan_fkey';
            columns: ['olusturan'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'charges_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'unit_balances';
            referencedColumns: ['unit_id'];
          },
          {
            foreignKeyName: 'charges_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'units';
            referencedColumns: ['id'];
          },
        ];
      };
      expenses: {
        Row: {
          aciklama: string | null;
          building_id: string;
          created_at: string;
          fis_url: string | null;
          id: string;
          iptal_at: string | null;
          kategori: Database['public']['Enums']['expense_category'];
          kaydeden: string | null;
          tarih: string;
          tutar: number;
        };
        ComputedFields: never;
        Insert: {
          aciklama?: string | null;
          building_id: string;
          created_at?: string;
          fis_url?: string | null;
          id?: string;
          iptal_at?: string | null;
          kategori: Database['public']['Enums']['expense_category'];
          kaydeden?: string | null;
          tarih?: string;
          tutar: number;
        };
        Update: {
          aciklama?: string | null;
          building_id?: string;
          created_at?: string;
          fis_url?: string | null;
          id?: string;
          iptal_at?: string | null;
          kategori?: Database['public']['Enums']['expense_category'];
          kaydeden?: string | null;
          tarih?: string;
          tutar?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'expenses_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_kaydeden_fkey';
            columns: ['kaydeden'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      invites: {
        Row: {
          ad: string;
          building_id: string;
          created_at: string;
          iptal_at: string | null;
          kod: string;
          kullanan: string | null;
          kullanildi_at: string | null;
          occupancy_id: string | null;
          olusturan: string | null;
          son_gecerlilik: string;
          soyad: string;
          tip: Database['public']['Enums']['occupancy_type'];
          unit_id: string;
          yerine: string | null;
        };
        ComputedFields: never;
        Insert: {
          ad: string;
          building_id: string;
          created_at?: string;
          iptal_at?: string | null;
          kod: string;
          kullanan?: string | null;
          kullanildi_at?: string | null;
          occupancy_id?: string | null;
          olusturan?: string | null;
          son_gecerlilik?: string;
          soyad?: string;
          tip: Database['public']['Enums']['occupancy_type'];
          unit_id: string;
          yerine?: string | null;
        };
        Update: {
          ad?: string;
          building_id?: string;
          created_at?: string;
          iptal_at?: string | null;
          kod?: string;
          kullanan?: string | null;
          kullanildi_at?: string | null;
          occupancy_id?: string | null;
          olusturan?: string | null;
          son_gecerlilik?: string;
          soyad?: string;
          tip?: Database['public']['Enums']['occupancy_type'];
          unit_id?: string;
          yerine?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'invites_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invites_kullanan_fkey';
            columns: ['kullanan'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invites_occupancy_id_fkey';
            columns: ['occupancy_id'];
            isOneToOne: false;
            referencedRelation: 'occupancies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invites_olusturan_fkey';
            columns: ['olusturan'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invites_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'unit_balances';
            referencedColumns: ['unit_id'];
          },
          {
            foreignKeyName: 'invites_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'units';
            referencedColumns: ['id'];
          },
        ];
      };
      memberships: {
        Row: {
          aktif: boolean;
          building_id: string;
          created_at: string;
          duyuru_yetkisi: boolean;
          id: string;
          rol: Database['public']['Enums']['member_role'];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          aktif?: boolean;
          building_id: string;
          created_at?: string;
          duyuru_yetkisi?: boolean;
          id?: string;
          rol?: Database['public']['Enums']['member_role'];
          user_id: string;
        };
        Update: {
          aktif?: boolean;
          building_id?: string;
          created_at?: string;
          duyuru_yetkisi?: boolean;
          id?: string;
          rol?: Database['public']['Enums']['member_role'];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'memberships_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'memberships_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      occupancies: {
        Row: {
          ad: string;
          baslangic: string;
          bitis: string | null;
          building_id: string;
          created_at: string;
          id: string;
          soyad: string;
          telefon: string | null;
          tip: Database['public']['Enums']['occupancy_type'];
          unit_id: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          ad: string;
          baslangic?: string;
          bitis?: string | null;
          building_id: string;
          created_at?: string;
          id?: string;
          soyad?: string;
          telefon?: string | null;
          tip: Database['public']['Enums']['occupancy_type'];
          unit_id: string;
          user_id?: string | null;
        };
        Update: {
          ad?: string;
          baslangic?: string;
          bitis?: string | null;
          building_id?: string;
          created_at?: string;
          id?: string;
          soyad?: string;
          telefon?: string | null;
          tip?: Database['public']['Enums']['occupancy_type'];
          unit_id?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'occupancies_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'occupancies_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'unit_balances';
            referencedColumns: ['unit_id'];
          },
          {
            foreignKeyName: 'occupancies_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'units';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'occupancies_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_allocations: {
        Row: {
          charge_id: string;
          payment_id: string;
          tutar: number;
        };
        ComputedFields: never;
        Insert: {
          charge_id: string;
          payment_id: string;
          tutar: number;
        };
        Update: {
          charge_id?: string;
          payment_id?: string;
          tutar?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_allocations_charge_id_fkey';
            columns: ['charge_id'];
            isOneToOne: false;
            referencedRelation: 'charge_balances';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_allocations_charge_id_fkey';
            columns: ['charge_id'];
            isOneToOne: false;
            referencedRelation: 'charges';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_allocations_payment_id_fkey';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
        ];
      };
      payments: {
        Row: {
          building_id: string;
          created_at: string;
          dekont_url: string | null;
          durum: Database['public']['Enums']['payment_status'];
          id: string;
          ilgili_donemler: string[] | null;
          iptal_at: string | null;
          iptal_eden: string | null;
          karar_at: string | null;
          karar_veren: string | null;
          kaydeden: string | null;
          not_metni: string | null;
          odeyen_ad: string | null;
          odeyen_occupancy_id: string | null;
          ret_nedeni: string | null;
          tarih: string;
          tutar: number;
          unit_id: string;
          yontem: Database['public']['Enums']['payment_method'];
        };
        ComputedFields: never;
        Insert: {
          building_id: string;
          created_at?: string;
          dekont_url?: string | null;
          durum: Database['public']['Enums']['payment_status'];
          id?: string;
          ilgili_donemler?: string[] | null;
          iptal_at?: string | null;
          iptal_eden?: string | null;
          karar_at?: string | null;
          karar_veren?: string | null;
          kaydeden?: string | null;
          not_metni?: string | null;
          odeyen_ad?: string | null;
          odeyen_occupancy_id?: string | null;
          ret_nedeni?: string | null;
          tarih?: string;
          tutar: number;
          unit_id: string;
          yontem: Database['public']['Enums']['payment_method'];
        };
        Update: {
          building_id?: string;
          created_at?: string;
          dekont_url?: string | null;
          durum?: Database['public']['Enums']['payment_status'];
          id?: string;
          ilgili_donemler?: string[] | null;
          iptal_at?: string | null;
          iptal_eden?: string | null;
          karar_at?: string | null;
          karar_veren?: string | null;
          kaydeden?: string | null;
          not_metni?: string | null;
          odeyen_ad?: string | null;
          odeyen_occupancy_id?: string | null;
          ret_nedeni?: string | null;
          tarih?: string;
          tutar?: number;
          unit_id?: string;
          yontem?: Database['public']['Enums']['payment_method'];
        };
        Relationships: [
          {
            foreignKeyName: 'payments_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_iptal_eden_fkey';
            columns: ['iptal_eden'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_karar_veren_fkey';
            columns: ['karar_veren'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_kaydeden_fkey';
            columns: ['kaydeden'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_odeyen_occupancy_id_fkey';
            columns: ['odeyen_occupancy_id'];
            isOneToOne: false;
            referencedRelation: 'occupancies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'unit_balances';
            referencedColumns: ['unit_id'];
          },
          {
            foreignKeyName: 'payments_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'units';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          ad: string;
          created_at: string;
          deleted_at: string | null;
          gorulen_turlar: string[];
          id: string;
          kvkk_onay_at: string | null;
          push_token: string | null;
          soyad: string;
          telefon: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ad?: string;
          created_at?: string;
          deleted_at?: string | null;
          gorulen_turlar?: string[];
          id: string;
          kvkk_onay_at?: string | null;
          push_token?: string | null;
          soyad?: string;
          telefon?: string | null;
          updated_at?: string;
        };
        Update: {
          ad?: string;
          created_at?: string;
          deleted_at?: string | null;
          gorulen_turlar?: string[];
          id?: string;
          kvkk_onay_at?: string | null;
          push_token?: string | null;
          soyad?: string;
          telefon?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: { platform: string; token: string; updated_at: string; user_id: string };
        ComputedFields: never;
        Insert: { platform?: string; token: string; updated_at?: string; user_id: string };
        Update: { platform?: string; token?: string; updated_at?: string; user_id?: string };
        Relationships: [];
      };
      reports: {
        Row: {
          announcement_id: string;
          building_id: string;
          created_at: string;
          id: string;
          neden: string | null;
          reporter: string;
        };
        ComputedFields: never;
        Insert: {
          announcement_id: string;
          building_id: string;
          created_at?: string;
          id?: string;
          neden?: string | null;
          reporter: string;
        };
        Update: {
          announcement_id?: string;
          building_id?: string;
          created_at?: string;
          id?: string;
          neden?: string | null;
          reporter?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reports_announcement_id_fkey';
            columns: ['announcement_id'];
            isOneToOne: false;
            referencedRelation: 'announcements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_reporter_fkey';
            columns: ['reporter'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      units: {
        Row: {
          ad: string;
          aidat_tutari: number | null;
          building_id: string;
          created_at: string;
          id: string;
          kat: string | null;
          sira: number;
        };
        ComputedFields: never;
        Insert: {
          ad: string;
          aidat_tutari?: number | null;
          building_id: string;
          created_at?: string;
          id?: string;
          kat?: string | null;
          sira?: number;
        };
        Update: {
          ad?: string;
          aidat_tutari?: number | null;
          building_id?: string;
          created_at?: string;
          id?: string;
          kat?: string | null;
          sira?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'units_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      charge_balances: {
        Row: {
          aciklama: string | null;
          building_id: string | null;
          created_at: string | null;
          donem: string | null;
          id: string | null;
          iptal_at: string | null;
          kalan: number | null;
          odenen: number | null;
          son_odeme: string | null;
          tip: Database['public']['Enums']['charge_type'] | null;
          tutar: number | null;
          unit_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'charges_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'charges_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'unit_balances';
            referencedColumns: ['unit_id'];
          },
          {
            foreignKeyName: 'charges_unit_id_fkey';
            columns: ['unit_id'];
            isOneToOne: false;
            referencedRelation: 'units';
            referencedColumns: ['id'];
          },
        ];
      };
      unit_balances: {
        Row: {
          alacak: number | null;
          borc: number | null;
          building_id: string | null;
          en_eski_son_odeme: string | null;
          gecikmis: number | null;
          unit_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'units_building_id_fkey';
            columns: ['building_id'];
            isOneToOne: false;
            referencedRelation: 'buildings';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      accept_invite: { Args: { p_kod: string }; Returns: Json };
      add_resident: {
        Args: {
          p_ad: string;
          p_baslangic?: string;
          p_soyad: string;
          p_telefon?: string;
          p_tip: Database['public']['Enums']['occupancy_type'];
          p_unit: string;
        };
        Returns: string;
      };
      add_unit: {
        Args: {
          p_ad: string;
          p_aidat?: number;
          p_building: string;
          p_kat?: string;
        };
        Returns: string;
      };
      add_units_bulk: {
        Args: {
          p_building: string;
          p_from: number;
          p_prefix?: string;
          p_to: number;
        };
        Returns: number;
      };
      approve_payment: { Args: { p_payment: string }; Returns: undefined };
      cash_summary: { Args: { p_building: string; p_donem: string }; Returns: Json };
      cancel_charge: { Args: { p_charge: string }; Returns: undefined };
      cancel_invite: { Args: { p_kod: string }; Returns: undefined };
      cancel_payment: { Args: { p_payment: string }; Returns: undefined };
      create_building: {
        Args: {
          p_ad: string;
          p_adres?: string;
          p_iban?: string;
          p_logo_url?: string;
          p_son_odeme_gunu?: number;
          p_varsayilan_aidat?: number;
        };
        Returns: string;
      };
      create_extra_charge: {
        Args: {
          p_aciklama: string;
          p_building: string;
          p_esit_bol?: boolean;
          p_son_odeme: string;
          p_tutar: number;
          p_unit_ids?: string[];
        };
        Returns: number;
      };
      create_invite: {
        Args: {
          p_ad?: string;
          p_occupancy?: string;
          p_soyad?: string;
          p_tip?: Database['public']['Enums']['occupancy_type'];
          p_unit: string;
          p_yerine?: string;
        };
        Returns: string;
      };
      create_monthly_charges: {
        Args: { p_building: string; p_donem: string };
        Returns: number;
      };
      delete_my_account: { Args: never; Returns: undefined };
      delete_unit: { Args: { p_unit: string }; Returns: undefined };
      move_out: {
        Args: { p_bitis?: string; p_occupancy: string };
        Returns: undefined;
      };
      mark_tour_seen: { Args: { p_tur: string }; Returns: undefined };
      preview_invite: { Args: { p_kod: string }; Returns: Json };
      record_payment: {
        Args: {
          p_not?: string;
          p_odeyen_ad?: string;
          p_odeyen_occupancy?: string;
          p_tarih?: string;
          p_tutar: number;
          p_unit: string;
          p_yontem: Database['public']['Enums']['payment_method'];
        };
        Returns: string;
      };
      register_push_token: { Args: { p_platform: string; p_token: string }; Returns: undefined };
      reject_payment: {
        Args: { p_neden: string; p_payment: string };
        Returns: undefined;
      };
      revert_payment_approval: { Args: { p_payment: string }; Returns: undefined };
      set_member_role: {
        Args: {
          p_building: string;
          p_rol: Database['public']['Enums']['member_role'];
          p_user: string;
        };
        Returns: undefined;
      };
      set_post_permission: {
        Args: { p_allow: boolean; p_building: string; p_user: string };
        Returns: undefined;
      };
      submit_payment: {
        Args: {
          p_dekont_url?: string;
          p_donemler?: string[];
          p_not?: string;
          p_tarih?: string;
          p_tutar: number;
          p_unit: string;
          p_yontem?: Database['public']['Enums']['payment_method'];
        };
        Returns: string;
      };
      transfer_management: {
        Args: { p_building: string; p_user: string };
        Returns: undefined;
      };
      update_payment: {
        Args: {
          p_not: string;
          p_payment: string;
          p_tarih: string;
          p_tutar: number;
          p_yontem: Database['public']['Enums']['payment_method'];
        };
        Returns: undefined;
      };
      update_payment_receipt: {
        Args: { p_dekont_url: string; p_payment: string };
        Returns: undefined;
      };
    };
    Enums: {
      charge_type: 'aidat' | 'ek';
      expense_category: 'temizlik' | 'elektrik' | 'su' | 'asansor' | 'bahce' | 'tamirat' | 'diger';
      member_role: 'yonetici' | 'yardimci' | 'sakin';
      occupancy_type: 'ev_sahibi' | 'kiraci';
      payment_method: 'nakit' | 'havale';
      payment_status: 'onay_bekliyor' | 'onaylandi' | 'reddedildi' | 'iptal';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      charge_type: ['aidat', 'ek'],
      expense_category: ['temizlik', 'elektrik', 'su', 'asansor', 'bahce', 'tamirat', 'diger'],
      member_role: ['yonetici', 'yardimci', 'sakin'],
      occupancy_type: ['ev_sahibi', 'kiraci'],
      payment_method: ['nakit', 'havale'],
      payment_status: ['onay_bekliyor', 'onaylandi', 'reddedildi', 'iptal'],
    },
  },
} as const;

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Lead, AgencySettings, Chain } from '../types';
import { defaultChains, defaultSettings } from '../data';

// Flashcards shares its Supabase project, and its admin accounts, with Aghaaz Portal.
// Tables and access rules: supabase/flashcards.sql
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = (): boolean => !!(url && anonKey);

let client: SupabaseClient | null = null;

const db = (): SupabaseClient => {
  if (!url || !anonKey) throw new Error('Supabase is not configured.');
  client ??= createClient(url, anonKey);
  return client;
};

/* ---------- Admin sign-in ---------- */

export const isAdmin = async (): Promise<boolean> => {
  if (!isSupabaseConfigured()) return false;
  const { data: { session } } = await db().auth.getSession();
  if (!session) return false;
  const { data, error } = await db().rpc('aghaaz_is_admin');
  if (error) throw error;
  return data === true;
};

// Returns an error message, or null when signed in as an admin
export const signInAdmin = async (email: string, password: string): Promise<string | null> => {
  if (!isSupabaseConfigured()) return 'The database is not configured.';
  const { error } = await db().auth.signInWithPassword({ email: email.trim(), password });
  if (error) return error.message;
  try {
    if (await isAdmin()) return null;
  } catch (err) {
    console.error('Admin check failed:', err);
    await signOutAdmin();
    return 'Could not check your access. Please try again.';
  }
  await signOutAdmin();
  return 'This account is not a portal admin.';
};

export const signOutAdmin = async (): Promise<void> => {
  if (isSupabaseConfigured()) await db().auth.signOut({ scope: 'local' });
};

/* ---------- Data. Every function throws on failure, so a failed read
   is never mistaken for an empty table and saved over real data. ---------- */

export const dbLoadActiveChainId = async (): Promise<string> => {
  const { data, error } = await db()
    .from('aghaaz_active_chain_id').select('chain_id').eq('id', 'active_id').maybeSingle();
  if (error) throw error;
  return data?.chain_id ?? 'chain-default';
};

export const dbSaveActiveChainId = async (chainId: string): Promise<void> => {
  const { error } = await db().from('aghaaz_active_chain_id').upsert({ id: 'active_id', chain_id: chainId });
  if (error) throw error;
};

export const dbLoadChains = async (): Promise<Chain[]> => {
  const { data, error } = await db()
    .from('aghaaz_chains').select('id, name, cards').order('created_at', { ascending: true });
  if (error) throw error;
  return data.length > 0 ? (data as Chain[]) : defaultChains;
};

export const dbSaveChains = async (chains: Chain[]): Promise<void> => {
  const { error } = await db()
    .from('aghaaz_chains').upsert(chains.map(({ id, name, cards }) => ({ id, name, cards })));
  if (error) throw error;
};

export const dbDeleteChain = async (chainId: string): Promise<void> => {
  const { error } = await db().from('aghaaz_chains').delete().eq('id', chainId);
  if (error) throw error;
};

const leadRow = (lead: Lead) => ({
  id: lead.id,
  name: lead.name,
  company: lead.company,
  email: lead.email,
  phone: lead.phone,
  choices: lead.choices,
  score: lead.score,
  status: lead.status,
  timestamp: lead.timestamp,
  duration_seconds: lead.durationSeconds ?? null,
  created_time: lead.createdTime || new Date().toISOString()
});

export const dbLoadLeads = async (): Promise<Lead[]> => {
  const { data, error } = await db()
    .from('aghaaz_leads').select('*').order('created_time', { ascending: false });
  if (error) throw error;
  return data.map(item => ({
    id: item.id,
    name: item.name || 'Anonymous Client',
    company: item.company || 'Self Employed',
    email: item.email || 'client@example.com',
    phone: item.phone || 'N/A',
    choices: item.choices || [],
    score: item.score ?? 0,
    status: item.status || 'Finished',
    timestamp: item.timestamp || 'Just now',
    createdTime: item.created_time || new Date().toISOString(),
    durationSeconds: item.duration_seconds ?? undefined
  }));
};

// Used by visitors: they may add a lead but cannot read any back
export const dbSubmitLead = async (lead: Lead): Promise<void> => {
  const { error } = await db().from('aghaaz_leads').insert(leadRow(lead));
  if (error) throw error;
};

export const dbUpdateLeadStatus = async (leadId: string, status: Lead['status']): Promise<void> => {
  const { error } = await db().from('aghaaz_leads').update({ status }).eq('id', leadId);
  if (error) throw error;
};

export const dbDeleteLead = async (leadId: string): Promise<void> => {
  const { error } = await db().from('aghaaz_leads').delete().eq('id', leadId);
  if (error) throw error;
};

export const dbLoadSettings = async (): Promise<AgencySettings> => {
  const { data, error } = await db().from('aghaaz_settings').select('*').eq('id', 'settings_id').maybeSingle();
  if (error) throw error;
  if (!data) return defaultSettings;
  return {
    logoUrl: data.logo_url,
    primaryColor: data.primary_color,
    accentColor: data.accent_color,
    salesforceActive: data.salesforce_active,
    mailchimpActive: data.mailchimp_active,
    slackActive: data.slack_active,
    emailAlerts: data.email_alerts,
    dailySummary: data.daily_summary,
    smsAlerts: data.sms_alerts,
    assignmentAlerts: data.assignment_alerts
  };
};

export const dbSaveSettings = async (settings: AgencySettings): Promise<void> => {
  const { error } = await db().from('aghaaz_settings').upsert({
    id: 'settings_id',
    logo_url: settings.logoUrl,
    primary_color: settings.primaryColor,
    accent_color: settings.accentColor,
    salesforce_active: settings.salesforceActive,
    mailchimp_active: settings.mailchimpActive,
    slack_active: settings.slackActive,
    email_alerts: settings.emailAlerts,
    daily_summary: settings.dailySummary,
    sms_alerts: settings.smsAlerts,
    assignment_alerts: settings.assignmentAlerts
  });
  if (error) throw error;
};

/* Bonfyre Supabase connection
 * Public publishable key only. Never put a Supabase secret/service-role key in browser code.
 */
(function () {
  const SUPABASE_URL = 'https://vnhktwuoazzucfctjgup.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_G2DdEY2sL8WuTv6PQItWBQ_1aqYloJy';

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.error('[Bonfyre] Supabase JS library did not load.');
    return;
  }

  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  });

  window.BonfyreSupabase = {
    client,

    async signUp({ email, password, username, displayName }) {
      return client.auth.signUp({
        email,
        password,
        options: {
          data: {
            username,
            display_name: displayName || username
          },
          emailRedirectTo: window.location.origin + '/apps/chat.html'
        }
      });
    },

    async signIn({ email, password }) {
      return client.auth.signInWithPassword({ email, password });
    },

    async signOut() {
      return client.auth.signOut();
    },

    async getProfile(userId) {
      return client.from('profiles')
        .select('id, username, display_name, avatar_url, created_at')
        .eq('id', userId)
        .maybeSingle();
    },

    onAuthStateChange(callback) {
      return client.auth.onAuthStateChange(callback);
    }
  };
})();

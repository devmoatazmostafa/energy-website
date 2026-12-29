(() => {
  const db = supabase.createClient(
    "https://olekddmtfulmnfyeqexn.supabase.co",
    "sb_publishable_3-BjCJhVafUVnlzB-_q9Rw_oOnBfseP"
  );
  window.db = db;
  const adminOnly = document.currentScript.hasAttribute("data-admin-only");
  if (adminOnly) document.documentElement.style.visibility = "hidden";

  async function isAdmin(session) {
    if (!session) return false;
    const { data } = await db.from("profiles").select("is_admin").eq("id", session.user.id).maybeSingle();
    return data?.is_admin === true;
  }

  db.auth.onAuthStateChange((event, session) => setTimeout(async () => {
    const admin = await isAdmin(session);
    if (!adminOnly) return;
    if (admin) document.documentElement.style.visibility = "";
    else location.replace("login.html");
  }, 0));
})();

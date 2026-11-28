import { useState, useEffect } from 'react';
import { supabase } from '../supabase';

export function useAuth() {
  const [user, setUser] = useState<any>(null);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);

  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDob, setRegDob] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [userOrderHistory, setUserOrderHistory] = useState<any[]>([]);

  const ensureLoyaltyProfile = async (currentUser: any) => {
    const meta = currentUser.user_metadata || {};
    const { data } = await supabase
      .from('customers_loyalty')
      .select('*')
      .eq('user_id', currentUser.id)
      .maybeSingle();

    if (data) {
      setCustomerName(data.full_name || meta.full_name || currentUser.email?.split('@')[0] || '');
      setCustomerPhone(data.phone || meta.phone || '');
      return;
    }

    const fallbackName = meta.full_name || meta.name || currentUser.email?.split('@')[0] || '';
    const fallbackPhone = meta.phone || meta.phone_number || '';

    // Δημιουργία προφίλ + 35 DKK bonus ΜΟΝΟ εφόσον έχει επιβεβαιωθεί το email
    if (currentUser.email_confirmed_at) {
      await supabase.from('customers_loyalty').upsert({
        user_id: currentUser.id,
        full_name: fallbackName,
        phone: fallbackPhone,
        date_of_birth: meta.date_of_birth || null,
        wallet_balance: 35,
      });
    }

    setCustomerName(fallbackName);
    setCustomerPhone(fallbackPhone);
  };

  useEffect(() => {
    const initSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        await ensureLoyaltyProfile(session.user);
      }
    };
    initSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user || null);
      if (session?.user) {
        await ensureLoyaltyProfile(session.user);
      } else {
        setCustomerName('');
        setCustomerPhone('');
      }
    });
    return () => { subscription.unsubscribe(); };
  }, []);

  const handleAuth = async (e: React.FormEvent, onSuccess: () => void) => {
    e.preventDefault();
    setAuthError('');
    setVerificationSent(false);

    if (authMode === 'signup') {
      if (!regName || !regPhone) {
        setAuthError('Missing Name or Phone.');
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/order`,
          data: {
            full_name: regName.trim(),
            phone: regPhone.trim(),
            date_of_birth: regDob || null,
          },
        },
      });

      if (error) {
        setAuthError(error.message);
        return;
      }

      // Αν η Supabase έχει ενεργό Confirm Email, το session είναι null μέχρι να πατηθεί το link
      if (data.user && !data.session) {
        setVerificationSent(true);
        return;
      }

      // Fallback αν για οποιονδήποτε λόγο το auto-confirm είναι ενεργό
      if (data.user && data.session) {
        setUser(data.user);
        await ensureLoyaltyProfile(data.user);
        onSuccess();
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          setAuthError('Please confirm your email address first (check your inbox/spam).');
        } else {
          setAuthError('Wrong email or password.');
        }
        return;
      }

      if (data.user) {
        setUser(data.user);
        await ensureLoyaltyProfile(data.user);
        onSuccess();
      }
    }
  };

  const fetchOrderHistory = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    if (data) setUserOrderHistory(data);
  };

  const logout = async (onLogout: () => void) => {
    await supabase.auth.signOut();
    setUser(null);
    setCustomerName('');
    setCustomerPhone('');
    setVerificationSent(false);
    onLogout();
  };

  return {
    user,
    authMode,
    setAuthMode,
    email,
    setEmail,
    password,
    setPassword,
    authError,
    setAuthError,
    verificationSent,
    setVerificationSent,
    regName,
    setRegName,
    regPhone,
    setRegPhone,
    regDob,
    setRegDob,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    userOrderHistory,
    handleAuth,
    fetchOrderHistory,
    logout,
  };
}

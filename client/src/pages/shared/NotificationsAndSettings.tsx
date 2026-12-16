import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Sun, Moon, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import type { NotificationItem } from '@/types';
import { Badge, Button, Card, EmptyState, SectionHeader } from '@/components/ui/Primitives';

export function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setItems(data as NotificationItem[]);
      });
  }, [user]);

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from('notifications').update({ read: true }).eq('user_id', user.id);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="UPDATES"
        title="Notifications"
        description="Stay informed on job updates, interview completions, and readiness milestones."
        actions={
          items.length > 0 && (
            <Button variant="secondary" size="sm" onClick={markAllRead}>
              <CheckCheck className="h-4 w-4" /> Mark All Read
            </Button>
          )
        }
      />
      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="You're All Caught Up"
          description="New job postings, recruiter shortlist updates, and readiness alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card key={n.id} className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-sm text-text-primary">{n.title}</span>
                  {!n.read && <Badge variant="amber">New</Badge>}
                </div>
                <p className="text-xs text-text-secondary">{n.message}</p>
              </div>
              <span className="text-[11px] text-text-muted shrink-0">
                {new Date(n.created_at).toLocaleDateString()}
              </span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { profile, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const sendPasswordReset = async () => {
    if (!user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast('Password reset email sent!', 'success');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <SectionHeader
        eyebrow="PREFERENCES"
        title="Account & Theme Settings"
        description="Manage appearance, security, and account details."
      />

      <Card className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-text-primary">Appearance Mode</h2>
          <p className="text-xs text-text-secondary">Switch between RozgaarHub Dark and Light themes.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
        </Button>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-amber-500" />
          <h2 className="font-display text-base font-bold text-text-primary">Account Security</h2>
        </div>
        <div className="text-xs text-text-secondary space-y-1">
          <p><strong className="text-text-primary">Signed in as:</strong> {profile?.email}</p>
          <p><strong className="text-text-primary">Role:</strong> <span className="capitalize">{profile?.role}</span></p>
        </div>
        <Button variant="secondary" size="sm" onClick={sendPasswordReset}>
          Send Password Reset Email
        </Button>
      </Card>
    </div>
  );
}

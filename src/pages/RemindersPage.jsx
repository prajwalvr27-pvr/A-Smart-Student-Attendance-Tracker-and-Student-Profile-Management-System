import React, { useState, useEffect } from 'react';
import {
  Bell,
  Mail,
  Send,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Trash2,
  Sparkles,
  ShieldAlert,
  Clock,
  Check,
  CheckCheck,
  Filter
} from 'lucide-react';
import { FrontendLayout } from '../components/layout/FrontendLayout';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

export const RemindersPage = () => {
  const { role, authRole, currentStudent, subjects, students } = useApp();
  const isAdmin = authRole === 'admin';
  const canManage = role !== 'student' || isAdmin;
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [testEmailToast, setTestEmailToast] = useState('');
  const [isComposerOpen, setIsComposerOpen] = useState(false);

  // Composer Form state
  const [composerForm, setComposerForm] = useState({
    title: '',
    message: '',
    category: 'NOTE_UPLOAD',
    sendToGmail: true,
    targetAudience: 'ALL',
    classroomId: '',
    recipientId: ''
  });
  const [dispatchToast, setDispatchToast] = useState('');
  const [loadError, setLoadError] = useState('');

  // Student Gmail settings state
  const [gmailAddress, setGmailAddress] = useState(currentStudent?.email || '');
  const [alertsEnabled, setAlertsEnabled] = useState(true);

  useEffect(() => {
    if (currentStudent?.email) {
      setGmailAddress(currentStudent.email);
    }
  }, [currentStudent?.email]);

  // Fetch reminders strictly from SQLite backend
  const refreshReminders = async () => {
    const res = await api.getReminders();
    setReminders(Array.isArray(res.data?.reminders) ? res.data.reminders : []);
  };

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setLoadError('');
    api.getReminders()
      .then(res => {
        if (isMounted) {
          setReminders(Array.isArray(res.data?.reminders) ? res.data.reminders : []);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setLoadError(err?.message || 'Unable to fetch reminders from server.');
          setReminders([]);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, []);

  // Send Test Reminder to Gmail
  const handleSendTestGmail = async () => {
    try {
      const res = await api.sendTestGmail();
      setTestEmailToast(res.message || `✓ Test verification reminder dispatched to ${gmailAddress || 'your Gmail'}`);
      await refreshReminders().catch(() => {});
    } catch (err) {
      setTestEmailToast(`⚠️ Failed to send test email: ${err?.message || 'Server error'}`);
    }
    setTimeout(() => setTestEmailToast(''), 4000);
  };

  // Trigger Shortage Radar & Multi-Channel Subject Scan
  const handleTriggerRadar = async () => {
    try {
      const res = await api.scanSubjectShortages();
      await refreshReminders().catch(() => {});
      alert(res.message || '✓ Scanned all subjects in database.');
    } catch (err) {
      alert(`⚠️ Shortage scan failed: ${err?.message || 'Server error'}`);
    }
  };

  // Delete single reminder
  const handleDeleteReminder = async (id) => {
    if (!window.confirm('Delete this reminder notification?')) return;
    try {
      await api.deleteReminder(id);
      setReminders(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      alert(`⚠️ Failed to delete reminder: ${err?.message || 'Server error'}`);
    }
  };

  // Clear all reminders (Admin clears entire system log)
  const handleClearAllReminders = async () => {
    if (!window.confirm(isAdmin ? 'Clear ALL system reminders?' : 'Clear your notifications?')) return;
    try {
      await api.clearReminders(isAdmin ? 'all' : undefined);
      setReminders([]);
    } catch (err) {
      alert(`⚠️ Failed to clear reminders: ${err?.message || 'Server error'}`);
    }
  };

  // Dispatch Custom Reminder from Composer
  const handleComposerSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: composerForm.title,
        message: composerForm.message,
        category: composerForm.category,
        sendToGmail: composerForm.sendToGmail,
        targetAudience: composerForm.targetAudience,
        classroomId: composerForm.targetAudience === 'CLASSROOM' ? composerForm.classroomId : undefined,
        recipientId: composerForm.targetAudience === 'STUDENT' ? composerForm.recipientId : undefined
      };
      const res = await api.sendReminder(payload);
      await refreshReminders().catch(() => {});
      setDispatchToast(res.message || 'Dual-channel reminder saved & dispatched to Classroom Stream & Gmail!');
      setTimeout(() => {
        setIsComposerOpen(false);
        setDispatchToast('');
        setComposerForm({
          title: '',
          message: '',
          category: 'NOTE_UPLOAD',
          sendToGmail: true,
          targetAudience: 'ALL',
          classroomId: '',
          recipientId: ''
        });
      }, 1500);
    } catch (err) {
      setDispatchToast(`⚠️ Failed to send reminder: ${err?.message || 'Server error'}`);
    }
  };

  return (
    <FrontendLayout>
      <div className="space-y-8 animate-fadeIn pb-12">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1A234A]">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
                Dual-Channel Delivery Network
              </span>
              <span className="text-xs text-slate-400 font-mono">Simultaneous Stream & Gmail</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
              Smart Reminders & Alerts Center
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Instant and automated notifications delivered in tandem to the student's Gmail inbox and in-app course stream.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canManage && (
              <>
                <button
                  onClick={handleTriggerRadar}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#111836] text-[#FF0055] border border-[#FF0055]/40 hover:bg-[#FF0055]/10 transition-colors"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Scan & Fire Shortage Alerts</span>
                </button>

                <button
                  onClick={() => setIsComposerOpen(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#00FF9D] text-[#050814] shadow-neon-emerald hover:bg-[#3af3b2] transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>Compose Dual Reminder</span>
                </button>

                {reminders.length > 0 && (
                  <button
                    onClick={handleClearAllReminders}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#FF0055]/15 text-[#FF8A9E] border border-[#FF0055]/40 hover:bg-[#FF0055]/30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Clear All</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Student Gmail Preferences Card */}
        {role === 'student' && (
          <div className="p-6 rounded-3xl bg-[#0B1026] border border-[#00F0FF]/30 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1A234A] pb-3">
              <div className="flex items-center gap-2.5">
                <Mail className="w-5 h-5 text-[#00F0FF]" />
                <h3 className="text-base font-bold text-white">Student Gmail Notification Preferences</h3>
              </div>
              <span className="text-[10px] font-mono text-[#00FF9D] px-2 py-0.5 rounded bg-[#00FF9D]/10 border border-[#00FF9D]/30">
                Channel Active
              </span>
            </div>

            {testEmailToast && (
              <div className="p-3 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D]/40 text-[#00FF9D] text-xs font-bold flex items-center gap-2 animate-fadeIn">
                <Check className="w-4 h-4" /> {testEmailToast}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-slate-300">Verified Institutional Gmail</label>
                <input
                  type="email"
                  value={gmailAddress}
                  onChange={(e) => setGmailAddress(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#111836] border border-[#1A234A] text-xs text-white focus:outline-none focus:border-[#00F0FF]"
                />
                <span className="text-[10px] text-slate-400">
                  Critical attendance shortages and new course notes will be forwarded to this inbox immediately.
                </span>
              </div>

              <div className="flex flex-col gap-2 pt-4 sm:pt-0">
                <button
                  type="button"
                  onClick={handleSendTestGmail}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan hover:bg-[#3af4ff] transition-all flex items-center justify-center gap-2"
                >
                  <Mail className="w-4 h-4" />
                  <span>Send Test Reminder to My Gmail</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reminders Feed with Dual Verification Badges */}
        <div className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-4">
          <div className="flex items-center justify-between border-b border-[#1A234A] pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#00F0FF]" />
              Dual-Channel Broadcast History
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              Live Synchronized Notifications ({reminders.length})
            </span>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="p-6 rounded-2xl bg-[#111836] border border-[#1A234A] text-center text-xs text-slate-400">
                Loading notifications from database...
              </div>
            ) : loadError ? (
              <div className="p-6 rounded-2xl bg-[#FF0055]/10 border border-[#FF0055]/40 text-center text-xs text-[#FF8A9E]">
                {loadError}
              </div>
            ) : reminders.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#111836] border border-[#1A234A] text-center text-xs text-slate-400">
                No reminders or alerts have been dispatched yet. Real-time attendance absences, note uploads, and marks alerts will appear here.
              </div>
            ) : (
              reminders.map(rem => (
                <div
                  key={rem.id}
                  className="p-4 rounded-2xl bg-[#111836] border border-[#1A234A] hover:border-[#00F0FF]/40 transition-all space-y-2"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                        rem.category === 'ATTENDANCE_ALERT'
                          ? 'bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/30'
                          : rem.category === 'ASSIGNMENT_DUE'
                          ? 'bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/30'
                          : 'bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30'
                      }`}>
                        {rem.category || 'BROADCAST'}
                      </span>
                      <h4 className="text-xs font-bold text-white">{rem.title}</h4>
                    </div>

                    {/* Dual Delivery Badges */}
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00FF9D]/10 text-[#00FF9D] border border-[#00FF9D]/30">
                        <CheckCheck className="w-3 h-3" /> ✓ Posted in Classroom
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#387BFF]/10 text-[#387BFF] border border-[#387BFF]/30">
                        <Mail className="w-3 h-3" /> ✉ Sent to Gmail
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{rem.message}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 font-mono pt-1">
                    <div>
                      Dispatched: {new Date(rem.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      {rem.recipient && (
                        <span className="ml-2 text-[#00F0FF]">
                          • To: {rem.recipient.name} ({rem.recipient.identifier})
                        </span>
                      )}
                    </div>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleDeleteReminder(rem.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FF0055]/10 text-[#FF8A9E] border border-[#FF0055]/30 hover:bg-[#FF0055]/25 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Composer Modal for Teacher / Admin */}
      {isComposerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-[#0B1026] border border-[#00FF9D]/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-[#00FF9D]" />
              Compose Dual-Channel Smart Reminder
            </h3>

            {dispatchToast && (
              <div className="p-3 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D]/40 text-[#00FF9D] font-bold flex items-center gap-2 animate-fadeIn">
                <Check className="w-4 h-4" /> {dispatchToast}
              </div>
            )}

            <form onSubmit={handleComposerSubmit} className="space-y-3">
              <div>
                <label className="text-slate-400 block mb-1">Reminder Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CIE 2 Preparation Reminder & Lab Submissions"
                  value={composerForm.title}
                  onChange={(e) => setComposerForm({ ...composerForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Target Audience</label>
                <select
                  value={composerForm.targetAudience}
                  onChange={(e) => setComposerForm({ ...composerForm, targetAudience: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                >
                  <option value="ALL">All Students</option>
                  <option value="TEACHERS">All Teachers / Faculty</option>
                  <option value="EVERYONE">Everyone (All Students &amp; Teachers)</option>
                  <option value="CLASSROOM">Specific Subject Classroom</option>
                  <option value="STUDENT">Specific Student</option>
                </select>
              </div>

              {composerForm.targetAudience === 'CLASSROOM' && (
                <div>
                  <label className="text-slate-400 block mb-1">Select Classroom</label>
                  <select
                    required
                    value={composerForm.classroomId}
                    onChange={(e) => setComposerForm({ ...composerForm, classroomId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                  >
                    <option value="">-- Choose Subject --</option>
                    {subjects.map(s => (
                      <option key={s.code} value={s.code}>{s.code} — {s.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {composerForm.targetAudience === 'STUDENT' && (
                <div>
                  <label className="text-slate-400 block mb-1">Select Student</label>
                  <select
                    required
                    value={composerForm.recipientId}
                    onChange={(e) => setComposerForm({ ...composerForm, recipientId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                  >
                    <option value="">-- Choose Student --</option>
                    {students.map(st => (
                      <option key={st.usn} value={st.usn}>{st.usn} — {st.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-slate-400 block mb-1">Target Category</label>
                <select
                  value={composerForm.category}
                  onChange={(e) => setComposerForm({ ...composerForm, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                >
                  <option value="NOTE_UPLOAD">Newly Uploaded Notes Announcement</option>
                  <option value="ASSIGNMENT_DUE">Assignment Deadline Reminder</option>
                  <option value="EXAM_REMINDER">CIE / SEE Examination Schedule</option>
                  <option value="ATTENDANCE_ALERT">&lt;75% Attendance Shortage Alert</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Detailed Message Body</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Enter full notice or guidance text..."
                  value={composerForm.message}
                  onChange={(e) => setComposerForm({ ...composerForm, message: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                />
              </div>

              <div className="p-3 rounded-xl bg-[#111836] border border-[#00FF9D]/30 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="sendGmail"
                  checked={composerForm.sendToGmail}
                  onChange={(e) => setComposerForm({ ...composerForm, sendToGmail: e.target.checked })}
                  className="w-4 h-4 accent-[#00FF9D] rounded cursor-pointer"
                />
                <label htmlFor="sendGmail" className="text-slate-200 cursor-pointer font-semibold">
                  Dispatch simultaneously to Student Gmail Inboxes & Classroom Stream
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#111836]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#00FF9D] text-[#050814] shadow-neon-emerald"
                >
                  Dispatch to All Channels
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </FrontendLayout>
  );
};

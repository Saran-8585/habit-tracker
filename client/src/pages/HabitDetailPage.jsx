import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Flame, ArrowLeft, Edit3, Archive, Trash2, Calendar, Target,
  TrendingUp, FileText, Check, Circle,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Line, CartesianGrid, Legend } from 'recharts';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import { cn } from '../utils/cn';

const categoryColors = {
  Health: 'green', Fitness: 'orange', Mindfulness: 'purple',
  Productivity: 'blue', Learning: 'teal', Social: 'amber', Other: 'gray',
};

export function HabitDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [habit, setHabit] = useState(null);
  const [logs, setLogs] = useState([]);
  const [streaks, setStreaks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartView, setChartView] = useState('week');
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [habitRes, logsRes, streaksRes] = await Promise.all([
        api.get(`/habits/${id}`),
        api.get(`/logs/habit/${id}`),
        api.get(`/streaks/habit/${id}`),
      ]);
      setHabit(habitRes.data);
      setLogs(logsRes.data);
      setStreaks(streaksRes.data);
    } catch {
      addToast('Failed to load habit', 'error');
      navigate('/habits');
    }
    setLoading(false);
  };

  const toggleDay = async (date) => {
    try {
      const existing = logs.find(l => l.log_date === date);
      const { data } = await api.post('/logs', {
        habit_id: id,
        log_date: date,
        is_completed: existing ? !existing.is_completed : true,
      });
      if (data.milestone) addToast(`🔥 ${data.milestone} day streak!`, 'streak');
      loadData();
    } catch { addToast('Failed to update', 'error'); }
  };

  const archiveHabit = async () => {
    try {
      await api.patch(`/habits/${id}/archive`);
      addToast('Habit archived', 'success');
      navigate('/habits');
    } catch { addToast('Failed to archive', 'error'); }
  };

  const deleteHabit = async () => {
    try {
      await api.delete(`/habits/${id}`);
      addToast('Habit deleted', 'success');
      navigate('/habits');
    } catch { addToast('Failed to delete', 'error'); }
  };

  const chartData = useMemo(() => {
    if (!habit || !logs.length) return [];
    const now = new Date();
    const days = chartView === 'week' ? 7 : chartView === 'month' ? 30 : 90;
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const log = logs.find(l => l.log_date === dateStr);
      data.push({
        date: dateStr,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        completed: log && log.is_completed ? 1 : 0,
      });
    }
    return data;
  }, [logs, chartView]);

  const heatmapData = useMemo(() => {
    const map = {};
    logs.forEach(l => { map[l.log_date] = l.is_completed; });
    const cells = [];
    const today = new Date();
    for (let i = 364; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      cells.push({ date: dateStr, completed: map[dateStr] || false });
    }
    return cells;
  }, [logs]);

  const heatmapWeeks = useMemo(() => {
    const weeks = [];
    let currentWeek = [];
    const firstDay = new Date(heatmapData[0]?.date + 'T00:00:00');
    const dayOfWeek = firstDay.getDay();
    for (let i = 0; i < dayOfWeek; i++) currentWeek.push(null);
    heatmapData.forEach(cell => {
      currentWeek.push(cell);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    });
    if (currentWeek.length > 0) weeks.push(currentWeek);
    return weeks;
  }, [heatmapData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!habit) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
      <button onClick={() => navigate('/habits')} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
        <ArrowLeft size={16} /> Back to Habits
      </button>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor: habit.color_theme + '20' }}>
            <Flame size={28} style={{ color: habit.color_theme }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{habit.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge color={categoryColors[habit.category] || 'gray'}>{habit.category}</Badge>
              <span className="text-sm text-gray-500">{habit.frequency_type.replace('_', ' ')}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => navigate(`/habits/edit/${id}`)}><Edit3 size={16} /></Button>
          <Button variant="ghost" onClick={archiveHabit}><Archive size={16} /></Button>
          <Button variant="ghost" onClick={() => setShowDelete(true)} className="text-red-500"><Trash2 size={16} /></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon={Flame} label="Current Streak" value={`${habit.current_streak} days`} color="#f97316" />
        <StatCard icon={Trophy} label="Longest Streak" value={`${habit.longest_streak} days`} color="#f59e0b" />
        <StatCard icon={Check} label="Total Completions" value={habit.total_completions} color="#10b981" />
        <StatCard icon={Target} label="Rate (30d)" value={`${habit.completion_rate_30}%`} color="#0d9488" />
      </div>

      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Activity Calendar</h3>
          <div className="overflow-x-auto">
            <div className="inline-flex flex-col gap-1 min-w-[700px]">
              <div className="flex gap-0.5">
                <div className="w-8" />
                {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => (
                  <div key={m} className="text-[10px] text-gray-400 flex-1">{i % 2 === 0 ? m : ''}</div>
                ))}
              </div>
              <div className="flex gap-0.5">
                <div className="w-8 flex flex-col gap-0.5 mr-0.5">
                  {['Mon', '', 'Wed', '', 'Fri', ''].map(d => (
                    <div key={d} className="h-3 text-[9px] text-gray-400 leading-3">{d}</div>
                  ))}
                </div>
                {heatmapWeeks.map((week, wi) => (
                  <div key={wi} className="flex flex-col gap-0.5">
                    {week.map((cell, di) => (
                      <div key={di} className="relative group">
                        {cell ? (
                          <button
                            onClick={() => toggleDay(cell.date)}
                            className={cn(
                              'w-3 h-3 rounded-sm transition-colors cursor-pointer',
                              cell.completed ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'
                            )}
                          />
                        ) : <div className="w-3 h-3" />}
                        {cell && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-gray-900 text-white text-[10px] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-10 transition-opacity">
                            {cell.date}: {cell.completed ? 'Completed' : 'Missed'}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Progress Chart</h3>
            <div className="flex gap-1">
              {['week', 'month', 'year'].map(v => (
                <button key={v} onClick={() => setChartView(v)}
                  className={cn('px-3 py-1 rounded-md text-xs font-medium transition-colors',
                    chartView === v ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                  )}>
                  {v === 'week' ? 'Week' : v === 'month' ? 'Month' : 'Year'}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#9ca3af" interval="preserveStartEnd" />
              <YAxis domain={[0, 1]} tick={false} stroke="#9ca3af" />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} labelFormatter={(l) => `Date: ${l}`} formatter={(v) => [v ? 'Completed' : 'Missed', 'Status']} />
              <Bar dataKey="completed" fill="#0d9488" radius={[3, 3, 0, 0]} maxBarSize={12} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Best Streaks History</h3>
            {streaks.length === 0 ? (
              <p className="text-sm text-gray-500">No streaks yet</p>
            ) : (
              <div className="space-y-2">
                {streaks.slice(0, 10).map((s, i) => (
                  <div key={i} className="flex items-center justify-between text-sm py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                    <div>
                      <span className="text-gray-700 dark:text-gray-300 font-medium">{s.length} days</span>
                      <span className="text-gray-400 ml-2">
                        {s.start_date} – {s.end_date}
                      </span>
                    </div>
                    {s.is_current && <Badge color="green">Active</Badge>}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Daily Notes</h3>
            {logs.filter(l => l.note).length === 0 ? (
              <p className="text-sm text-gray-500">No notes recorded yet</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {logs.filter(l => l.note).slice(0, 20).map(log => (
                  <div key={log._id} className="text-sm p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <p className="text-xs text-gray-400 mb-1">{log.log_date}</p>
                    <p className="text-gray-700 dark:text-gray-300">{log.note}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={deleteHabit}
        title="Delete Habit"
        message="Are you sure you want to delete this habit? All logs, streaks, and reminders will be permanently removed."
        confirmText="Delete"
        requireType="DELETE"
      />
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Icon size={20} style={{ color }} />
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-base font-bold text-gray-900 dark:text-white" style={{ color }}>{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

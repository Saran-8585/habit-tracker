import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame, Target, CalendarCheck, TrendingUp, AlertTriangle,
  Zap, BarChart3, Activity, Award,
} from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';

export function AnalyticsPage() {
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [byCategory, setByCategory] = useState([]);
  const [byDay, setByDay] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const [bestPerforming, setBestPerforming] = useState([]);
  const [needsAttention, setNeedsAttention] = useState([]);
  const [monthlySummary, setMonthlySummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        s, t, c, d, h, b, n, m,
      ] = await Promise.all([
        api.get('/analytics/summary'),
        api.get('/analytics/trend?period=30'),
        api.get('/analytics/by-category'),
        api.get('/analytics/by-day-of-week'),
        api.get('/analytics/heatmap'),
        api.get('/analytics/best-performing'),
        api.get('/analytics/needs-attention'),
        api.get('/analytics/monthly-summary'),
      ]);
      setSummary(s.data);
      setTrend(t.data);
      setByCategory(c.data);
      setByDay(d.data);
      setHeatmap(h.data);
      setBestPerforming(b.data);
      setNeedsAttention(n.data);
      setMonthlySummary(m.data);
    } catch { addToast('Failed to load analytics', 'error'); }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-40 bg-gray-200 dark:bg-gray-700 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  const today = new Date();
  const heatmapCells = [];
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const entry = heatmap.find(h => h.date === dateStr);
    heatmapCells.push({ date: dateStr, count: entry ? entry.count : 0 });
  }

  const weeks = [];
  let currentWeek = [];
  const firstDay = new Date(heatmapCells[0].date + 'T00:00:00');
  for (let i = 0; i < firstDay.getDay(); i++) currentWeek.push(null);
  heatmapCells.forEach(cell => {
    currentWeek.push(cell);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  });
  if (currentWeek.length > 0) weeks.push(currentWeek);

  const maxCount = Math.max(...heatmapCells.map(c => c.count), 1);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics & Insights</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon={Target} label="Active Habits" value={summary?.active_habits} color="text-primary" />
        <StatCard icon={Zap} label="Completion Rate" value={`${summary?.completion_rate_30 || 0}%`} color="text-purple-500" />
        <StatCard icon={CalendarCheck} label="Total Completions" value={summary?.total_completions} color="text-blue-500" />
        <StatCard icon={Flame} label="Active Streaks" value={summary?.active_streaks} color="text-orange-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Daily Completion Trend (30 days)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#9ca3af" interval="preserveStartEnd" />
                <YAxis stroke="#9ca3af" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Line type="monotone" dataKey="rate" stroke="#0d9488" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Completions by Category</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={byCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" stroke="#9ca3af" />
                <YAxis type="category" dataKey="category" stroke="#9ca3af" tick={{ fontSize: 11 }} width={90} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="count" fill="#0d9488" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">By Day of Week</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={byDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="count" fill="#0d9488" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Monthly Summary</h3>
            {monthlySummary ? (
              <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                <p>{monthlySummary.summary}</p>
                <div className="flex gap-4 mt-3 text-xs text-gray-500">
                  <span>{monthlySummary.total_completions} completions</span>
                  <span>{monthlySummary.habits_completed} habits</span>
                  <span>{monthlySummary.avg_rate}% avg rate</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Loading...</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Overall Activity Heatmap</h3>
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
                  {['Mon', '', 'Wed', '', 'Fri', ''].map((d, i) => (
                    <div key={i} className="h-3 text-[9px] text-gray-400 leading-3">{d}</div>
                  ))}
                </div>
                {weeks.map((week, wi) => (
                  <div key={wi} className="flex flex-col gap-0.5">
                    {week.map((cell, di) => (
                      <div key={di} className="relative group">
                        {cell ? (
                          <div
                            className="w-3 h-3 rounded-sm"
                            style={{
                              backgroundColor: cell.count === 0 ? '#e5e7eb' :
                                `rgba(13, 148, 136, ${0.2 + (cell.count / maxCount) * 0.8})`,
                            }}
                          />
                        ) : <div className="w-3 h-3" />}
                        {cell && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-gray-900 text-white text-[10px] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-10 transition-opacity">
                            {cell.date}: {cell.count} completed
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Award size={18} className="text-yellow-500" /> Best Performing Habits
            </h3>
            {bestPerforming.length === 0 ? (
              <p className="text-sm text-gray-500">No data yet</p>
            ) : (
              <div className="space-y-3">
                {bestPerforming.map((h, i) => (
                  <div key={h.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => navigate(`/habits/${h.id}`)}>
                    <span className="text-lg font-bold text-gray-400 w-6">{i + 1}</span>
                    <Flame size={18} style={{ color: h.color_theme }} />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{h.name}</p>
                      <p className="text-xs text-gray-500">{h.completions_30} completions in 30 days</p>
                    </div>
                    <Badge color={h.current_streak >= 7 ? 'green' : 'amber'}>{h.current_streak} day streak</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <AlertTriangle size={18} className="text-red-500" /> Needs Attention
            </h3>
            {needsAttention.length === 0 ? (
              <p className="text-sm text-gray-500">All habits doing well! Great job! 🎉</p>
            ) : (
              <div className="space-y-3">
                {needsAttention.map(h => (
                  <div key={h.id} className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <Flame size={18} style={{ color: h.color_theme }} />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{h.name}</p>
                      <p className="text-xs text-red-600 dark:text-red-400">
                        Only {h.completed_14}/{h.total_days} days — {h.completion_rate_14}% rate
                      </p>
                    </div>
                    <button onClick={() => navigate(`/habits/edit/${h.id}`)} className="text-xs text-primary hover:underline">Adjust</button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Icon size={20} className={color || 'text-gray-400'} />
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

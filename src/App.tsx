import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Settings, 
  Calendar, 
  GraduationCap, 
  Clock, 
  CheckCircle2,
  ChevronRight,
  LogOut,
  User,
  Plus,
  Trash2,
  Lock,
  Users,
  Bell,
  BellOff
} from 'lucide-react';
import { StudentInfo, Grade, Activity, ScheduleDay } from './types';
import { storage } from './storage';
import { SUBJECTS, ADMIN_PASSWORD, DAYS_OF_WEEK } from './constants';

export default function App() {
  const [student, setStudent] = useState<StudentInfo | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'grades' | 'activities' | 'schedule' | 'admin'>('dashboard');
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  // Data states
  const [grades, setGrades] = useState<Grade[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [schedule, setSchedule] = useState<ScheduleDay[]>([]);
  const [allStudents, setAllStudents] = useState<(StudentInfo & { id: string })[]>([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const lastActivitiesCount = useRef(0);
  const lastGradesCount = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if ("Notification" in window) {
      setNotificationsEnabled(Notification.permission === "granted");
    }
  }, []);

  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      alert("Seu navegador não suporta notificações.");
      return;
    }
    
    try {
      const permission = await Notification.requestPermission();
      setNotificationsEnabled(permission === "granted");
      
      if (permission === "granted") {
        showNotification("🔔 Alarme Ativado!", "Você receberá avisos sobre novas notas e atividades.");
        alert("Notificações ativadas com sucesso!");
      } else if (permission === "denied") {
        alert("Para receber alertas, você precisa permitir as notificações nas configurações do seu navegador (clique no ícone de cadeado na barra de endereços).");
      }
    } catch (err) {
      console.error("Erro ao solicitar permissão:", err);
      // Fallback for some mobile browsers
      alert("Tente ativar as notificações nas configurações do seu navegador.");
    }
  };

  const triggerAlarmTest = () => {
    if (!notificationsEnabled) {
      requestNotificationPermission();
      return;
    }
    
    // Mostra notificação visual
    showNotification("🚨 TESTE DE ALARME!", "O sistema de avisos está funcionando perfeitamente.");
    
    // Feedback sonoro (Beep) para provar que está ativo
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const context = new AudioContextClass();
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.connect(gain);
        gain.connect(context.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, context.currentTime);
        gain.gain.setValueAtTime(0.1, context.currentTime);
        osc.start();
        osc.stop(context.currentTime + 0.3);
      }
    } catch (e) {
      console.log("Audio test failed:", e);
    }
  };

  const handleProfilePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && student) {
      if (file.size > 1024 * 1024) { // 1MB limit for localStorage safety
        alert("A imagem deve ser menor que 1MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const updatedStudent = { ...student, profilePicture: base64String };
        setStudent(updatedStudent);
        storage.setStudent(updatedStudent);
      };
      reader.readAsDataURL(file);
    }
  };

  const showNotification = (title: string, body: string) => {
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, { body, icon: '/favicon.ico' });
      }
    } catch (e) {
      console.warn("Notification failed:", e);
    }
  };

  // Load initial data
  useEffect(() => {
    const savedStudent = storage.getStudent();
    if (savedStudent) {
      setStudent(savedStudent);
      setGrades(storage.getGrades());
      setActivities(storage.getActivities());
      setSchedule(storage.getSchedule());
    }
    setLoading(false);
  }, []);

  const handleLogin = (name: string, grade: string, profilePicture?: string) => {
    const info: StudentInfo = { name, grade, profilePicture };
    storage.setStudent(info);
    setStudent(info);
    
    // Load data for the student
    setGrades(storage.getGrades());
    setActivities(storage.getActivities());
    setSchedule(storage.getSchedule());
  };

  const handleLogout = () => {
    if (confirm('Deseja realmente sair? (Isso limpará seus dados locais)')) {
      storage.clearAll();
      setStudent(null);
      setAdminAuthenticated(false);
      setActiveTab('dashboard');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!student) {
    return <WelcomeScreen onLogin={handleLogin} />;
  }

  const todayActivities = activities.filter(a => {
    const actDate = new Date(a.date);
    const today = new Date();
    return actDate.getFullYear() === today.getFullYear() &&
           actDate.getMonth() === today.getMonth() &&
           actDate.getDate() === today.getDate();
  });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-20 md:pb-0 md:pl-64">
      {/* Sidebar - Desktop */}
      <nav className="fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-gray-200 hidden md:flex flex-col p-6 z-30">
        <div className="flex items-center gap-3 mb-10">
          <div className="p-2 bg-blue-600 rounded-lg text-white">
            <GraduationCap size={24} />
          </div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">8° ANO "A" ONLINE</h1>
        </div>

        <div className="flex-1 space-y-1">
          <NavItem 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
            icon={<BookOpen size={20} />} 
            label="Início" 
          />
          <NavItem 
            active={activeTab === 'grades'} 
            onClick={() => setActiveTab('grades')} 
            icon={<CheckCircle2 size={20} />} 
            label="Minhas Notas" 
          />
          <NavItem 
            active={activeTab === 'activities'} 
            onClick={() => setActiveTab('activities')} 
            icon={<Calendar size={20} />} 
            label="Atividades" 
          />
          <NavItem 
            active={activeTab === 'schedule'} 
            onClick={() => setActiveTab('schedule')} 
            icon={<Clock size={20} />} 
            label="Horário Escolar" 
          />
        </div>

        <div className="pt-6 border-t border-gray-100">
          <NavItem 
            active={activeTab === 'admin'} 
            onClick={() => setActiveTab('admin')} 
            icon={<Settings size={20} />} 
            label="Painel ADM" 
          />
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full p-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors mt-2"
          >
            <LogOut size={20} />
            <span className="font-medium text-sm">Sair</span>
          </button>
        </div>
      </nav>

      {/* Bottom Nav - Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-3 md:hidden z-30">
        <MobileNavItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<BookOpen size={24} />} />
        <MobileNavItem active={activeTab === 'grades'} onClick={() => setActiveTab('grades')} icon={<CheckCircle2 size={24} />} />
        <MobileNavItem active={activeTab === 'activities'} onClick={() => setActiveTab('activities')} icon={<Calendar size={24} />} />
        <MobileNavItem active={activeTab === 'schedule'} onClick={() => setActiveTab('schedule')} icon={<Clock size={24} />} />
        <MobileNavItem active={activeTab === 'admin'} onClick={() => setActiveTab('admin')} icon={<Settings size={24} />} />
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 max-w-5xl mx-auto w-full">
        <header className="flex justify-between items-center mb-8">
          <div>
            <p className="text-gray-500 text-sm font-medium uppercase tracking-wider">Bem-vindo(a), {student.name}</p>
            <h2 className="text-2xl font-bold text-gray-900">{student.grade}ª Série</h2>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={requestNotificationPermission}
              className={`p-2 rounded-full transition-colors flex items-center justify-center ${notificationsEnabled ? 'text-green-600 bg-green-50' : 'text-gray-400 bg-gray-100 hover:bg-gray-200'}`}
              title={notificationsEnabled ? "Notificações Ativas" : "Ativar Notificações"}
            >
              {notificationsEnabled ? <Bell size={20} /> : <BellOff size={20} />}
            </button>
            
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleProfilePictureUpload}
            />
            
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="relative group transition-transform active:scale-95"
              title="Trocar Foto de Perfil"
            >
              {student.profilePicture ? (
                <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-white shadow-sm">
                  <img src={student.profilePicture} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 border-2 border-white shadow-sm">
                  <User size={20} />
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-1 shadow-sm border border-gray-100 opacity-0 group-hover:opacity-100 transition-opacity">
                <Plus size={10} className="text-blue-600" />
              </div>
            </button>

            <button 
              onClick={handleLogout}
              className="p-2 rounded-full text-red-500 bg-red-50 hover:bg-red-100 transition-colors md:hidden"
              title="Sair do Portal"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="bg-blue-600 rounded-3xl p-6 text-white shadow-xl shadow-blue-200 relative overflow-hidden">
                <div className="relative z-10">
                  <h3 className="text-lg font-medium opacity-90 mb-1">Status de Estudo</h3>
                  <p className="text-3xl font-bold mb-4">Mantenha o foco!</p>
                  <div className="flex items-center gap-2 text-sm opacity-80">
                    <Clock size={16} />
                    <span>{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                  </div>
                </div>
                <BookOpen className="absolute -right-4 -bottom-4 opacity-10 w-40 h-40" />
              </div>

              {/* Boletim no Dashboard */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 overflow-x-auto">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 border-b border-gray-50 pb-4">
                  <CheckCircle2 className="text-green-600" /> Boletim Geral
                </h3>
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="py-4 font-bold text-gray-400 text-xs uppercase tracking-wider">Matéria</th>
                      <th className="py-4 font-bold text-gray-400 text-xs uppercase tracking-wider text-center">1º Bim</th>
                      <th className="py-4 font-bold text-gray-400 text-xs uppercase tracking-wider text-center">2º Bim</th>
                      <th className="py-4 font-bold text-gray-400 text-xs uppercase tracking-wider text-center">3º Bim</th>
                      <th className="py-4 font-bold text-gray-400 text-xs uppercase tracking-wider text-center">4º Bim</th>
                      <th className="py-4 font-bold text-gray-400 text-xs uppercase tracking-wider text-center">Final</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SUBJECTS.map(subject => {
                      const getBim = (bim: number) => {
                        const bimGrades = grades.filter(g => g.subject === subject && g.bimestre === bim);
                        if (bimGrades.length === 0) return '-';
                        return (bimGrades.reduce((acc, curr) => acc + curr.value, 0) / bimGrades.length).toFixed(1);
                      };
                      
                      const b1 = getBim(1);
                      const b2 = getBim(2);
                      const b3 = getBim(3);
                      const b4 = getBim(4);
                      
                      const validGrades = [b1, b2, b3, b4].filter(g => g !== '-').map(Number);
                      const annualAvg = validGrades.length > 0 
                        ? (validGrades.reduce((a, b) => a + b, 0) / validGrades.length).toFixed(1)
                        : '-';

                      return (
                        <tr key={subject} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                          <td className="py-4 font-bold text-gray-900 truncate pr-4">{subject}</td>
                          <td className={`py-4 text-center font-semibold ${Number(b1) < 6 && b1 !== '-' ? 'text-red-500' : 'text-gray-700'}`}>{b1}</td>
                          <td className={`py-4 text-center font-semibold ${Number(b2) < 6 && b2 !== '-' ? 'text-red-500' : 'text-gray-700'}`}>{b2}</td>
                          <td className={`py-4 text-center font-semibold ${Number(b3) < 6 && b3 !== '-' ? 'text-red-500' : 'text-gray-700'}`}>{b3}</td>
                          <td className={`py-4 text-center font-semibold ${Number(b4) < 6 && b4 !== '-' ? 'text-red-500' : 'text-gray-700'}`}>{b4}</td>
                          <td className="py-4 text-center">
                            <span className={`px-2 py-1 rounded-lg font-black text-sm ${Number(annualAvg) >= 6 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {annualAvg}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Bell className="text-blue-600" size={20} />
                      <h3 className="text-lg font-bold text-gray-900">Alarme e Avisos</h3>
                    </div>
                    <div 
                      onClick={requestNotificationPermission}
                      className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors duration-300 ${notificationsEnabled ? 'bg-green-500' : 'bg-gray-300'}`}
                    >
                      <div className={`w-4 h-4 bg-white rounded-full transition-transform duration-300 ${notificationsEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                    </div>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed mb-4">
                    {notificationsEnabled 
                      ? "Ativado! Você receberá um aviso sonoro (beep) e visual sempre que houver novas atualizações postadas."
                      : "Desativado. Clique no botão abaixo para ativar as notificações e não perder nenhuma atualização escolar."}
                  </p>
                  <button 
                    onClick={triggerAlarmTest}
                    className="w-full py-3 bg-gray-50 text-gray-700 font-bold rounded-xl hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
                  >
                    {notificationsEnabled ? "Testar Alarme (Tocar agora)" : "Ativar Alarme agora"}
                  </button>
                </div>

                <DashboardCard 
                  title="Atividades de Hoje" 
                  icon={<Calendar size={20} className="text-purple-600" />}
                  items={todayActivities}
                  emptyMessage="Nenhuma atividade para hoje."
                />
              </div>
            </motion.div>
          )}

          {activeTab === 'grades' && (
            <GradesView grades={grades} setGrades={setGrades} />
          )}

          {activeTab === 'activities' && (
            <ActivitiesView activities={activities} />
          )}

          {activeTab === 'schedule' && (
            <ScheduleView schedule={schedule} />
          )}

          {activeTab === 'admin' && (
            <AdminPanel 
              authenticated={adminAuthenticated} 
              onAuthSuccess={() => {
                setAdminAuthenticated(true);
              }}
              activities={activities}
              setActivities={setActivities}
              schedule={schedule}
              setSchedule={setSchedule}
              students={allStudents}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

// Sub-components

function WelcomeScreen({ onLogin }: { onLogin: (name: string, grade: string, profilePicture?: string) => void }) {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [profilePicture, setProfilePicture] = useState<string | undefined>();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const welcomeFileInputRef = useRef<HTMLInputElement>(null);

  const handleWelcomePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        alert("A imagem deve ser menor que 1MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicture(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (name && grade) {
      setIsLoggingIn(true);
      console.log("Iniciando login para:", name);
      try {
        await onLogin(name, grade, profilePicture);
      } catch (err: any) {
        console.error("Erro no componente de login:", err);
        setLoginError(err.message || "Erro inesperado ao entrar no portal");
        setIsLoggingIn(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-blue-600 flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="p-4 bg-blue-50 rounded-2xl text-blue-600 mb-4">
            <GraduationCap size={48} />
          </div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight text-center">8° ANO "A" ONLINE</h1>
          <p className="text-gray-500 font-medium text-center">Seu portal escolar inteligente</p>
        </div>

        {loginError && (
          <div className="bg-red-50 text-red-600 p-4 rounded-2xl mb-6 text-sm font-bold border border-red-100">
            {loginError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col items-center mb-6">
            <input 
              type="file" 
              ref={welcomeFileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleWelcomePhoto}
            />
            <button 
              type="button"
              onClick={() => welcomeFileInputRef.current?.click()}
              className="relative group transition-all"
            >
              {profilePicture ? (
                <div className="h-20 w-20 rounded-full overflow-hidden border-4 border-blue-50 shadow-md">
                  <img src={profilePicture} alt="Selected profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <div className="h-20 w-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-400 border-4 border-blue-50 border-dashed hover:bg-blue-50 hover:text-blue-500 transition-colors">
                  <Plus size={32} />
                </div>
              )}
              <div className="absolute bottom-0 right-0 bg-blue-600 text-white p-1.5 rounded-full shadow-lg border-2 border-white">
                <Plus size={12} />
              </div>
            </button>
            <p className="text-xs text-gray-500 mt-2 font-medium">Foto de Perfil (Opcional)</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 ml-1 uppercase tracking-wider">Qual seu nome?</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-4 py-3 outline-none focus:border-blue-500 transition-all font-medium"
              placeholder="Ex: João Silva"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 ml-1 uppercase tracking-wider">Qual sua série?</label>
            <select 
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-4 py-3 outline-none focus:border-blue-500 transition-all font-medium"
              required
            >
              <option value="">Selecione a série</option>
              <option value="6">6ª Série</option>
              <option value="7">7ª Série</option>
              <option value="8">8ª Série</option>
              <option value="9">9ª Série</option>
              <option value="1">1º Ano Médio</option>
              <option value="2">2º Ano Médio</option>
              <option value="3">3º Ano Médio</option>
            </select>
          </div>
          <button 
            type="submit"
            disabled={isLoggingIn}
            className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 transition-transform active:scale-95 shadow-lg shadow-blue-200 mt-4 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isLoggingIn ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>Entrar no Portal</>
            )}
          </button>
          <div className="mt-4 p-4 bg-red-50 rounded-xl border border-red-100">
            <p className="text-center text-xs text-red-700 leading-relaxed font-black uppercase">
               ⚠️ O APLICATIVO NÃO EXIGE CONTA GOOGLE ⚠️
            </p>
            <p className="text-center text-[10px] text-red-600 mt-1 font-medium">
              (Se aparecer login do Google, é apenas uma proteção do site de hospedagem. O app é 100% livre e offline)
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all ${
        active ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:bg-gray-50'
      }`}
    >
      {icon}
      <span className="font-semibold text-sm">{label}</span>
      {active && <div className="ml-auto w-1 h-6 bg-blue-600 rounded-full" />}
    </button>
  );
}

function MobileNavItem({ active, onClick, icon }: { active: boolean, onClick: () => void, icon: React.ReactNode }) {
  return (
    <button 
      onClick={onClick}
      className={`p-2 rounded-xl ${active ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}
    >
      {icon}
    </button>
  );
}

function DashboardCard({ title, icon, items, emptyMessage }: { title: string, icon: React.ReactNode, items: any[], emptyMessage: string }) {
  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
      </div>
      <div className="space-y-3">
        {items.length > 0 ? (
          items.map((item, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <div>
                <p className="font-bold text-sm text-gray-800">{item.description || item.subject}</p>
                <p className="text-xs text-gray-500">{item.subject || item.label}</p>
              </div>
              <ChevronRight size={16} className="text-gray-300" />
            </div>
          ))
        ) : (
          <p className="text-sm text-gray-400 py-4 text-center">{emptyMessage}</p>
        )}
      </div>
    </div>
  );
}

// Main View Components

function GradesView({ grades, setGrades }: { grades: Grade[], setGrades: (g: Grade[]) => void }) {
  const [selectedSubject, setSelectedSubject] = useState<any>(SUBJECTS[0]);
  const [selectedBimestre, setSelectedBimestre] = useState<1 | 2 | 3 | 4>(1);
  const [newValue, setNewValue] = useState('');
  const [label, setLabel] = useState('');

  const addGrade = () => {
    if (newValue && label) {
      const newGrade: Grade = {
        id: Math.random().toString(36).substr(2, 9),
        subject: selectedSubject,
        value: parseFloat(newValue),
        label,
        bimestre: selectedBimestre,
        studentId: 'local-user'
      };
      const updatedGrades = [...grades, newGrade];
      setGrades(updatedGrades);
      storage.setGrades(updatedGrades);
      setNewValue('');
      setLabel('');
    }
  };

  const removeGrade = (id: string) => {
    const updatedGrades = grades.filter(g => g.id !== id);
    setGrades(updatedGrades);
    storage.setGrades(updatedGrades);
  };

  return (
    <motion.div 
      key="grades"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-4">Adicionar Nova Nota</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          <select 
            value={selectedSubject} 
            onChange={(e) => setSelectedSubject(e.target.value as any)}
            className="bg-gray-50 p-3 rounded-xl outline-none"
          >
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select 
            value={selectedBimestre} 
            onChange={(e) => setSelectedBimestre(Number(e.target.value) as any)}
            className="bg-gray-50 p-3 rounded-xl outline-none"
          >
            <option value={1}>1º Bimestre</option>
            <option value={2}>2º Bimestre</option>
            <option value={3}>3º Bimestre</option>
            <option value={4}>4º Bimestre</option>
          </select>
          <input 
            type="text" 
            placeholder="Ex: P1, Trabalho..." 
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="bg-gray-50 p-3 rounded-xl outline-none"
          />
          <input 
            type="number" 
            placeholder="Nota (0-10)" 
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            className="bg-gray-50 p-3 rounded-xl outline-none"
          />
          <button 
            onClick={addGrade}
            className="lg:col-span-2 bg-blue-600 text-white font-bold h-12 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} /> Adicionar
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold px-2">Detalhes das Avaliações</h3>
        {SUBJECTS.map(subject => {
          const subjectGrades = grades.filter(g => g.subject === subject);
          if (subjectGrades.length === 0) return null;
          
          return (
            <div key={subject} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
              <h4 className="text-lg font-bold text-blue-600 mb-4">{subject}</h4>
              <div className="space-y-2">
                {subjectGrades.sort((a, b) => a.bimestre - b.bimestre).map(g => (
                  <div key={g.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="bg-blue-100 text-blue-600 text-xs font-bold px-2 py-1 rounded-md">{g.bimestre}º Bim</span>
                      <span className="font-medium">{g.label}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`font-bold ${g.value >= 6 ? 'text-green-600' : 'text-red-600'}`}>{g.value.toFixed(1)}</span>
                      <button onClick={() => removeGrade(g.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

function ActivitiesView({ activities }: { activities: Activity[] }) {
  const sorted = [...activities].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  return (
    <motion.div key="activities" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col gap-4">
        {sorted.length > 0 ? (
          sorted.map(activity => (
            <div key={activity.id} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex gap-4">
              <div className="h-12 w-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 flex-shrink-0">
                <Calendar size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold uppercase tracking-widest text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
                    {activity.type.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-gray-400 font-medium">{new Date(activity.date).toLocaleDateString('pt-BR')}</span>
                </div>
                <h4 className="text-lg font-bold text-gray-900 mb-1">{activity.description}</h4>
                <p className="text-sm text-gray-500">{activity.subject}</p>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-gray-200">
            <Calendar className="mx-auto text-gray-300 mb-4" size={48} />
            <p className="text-gray-500 font-medium">Nenhuma atividade cadastrada pelos professores.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function ScheduleView({ schedule }: { schedule: ScheduleDay[] }) {
  const [selectedDay, setSelectedDay] = useState(DAYS_OF_WEEK[0]);
  const currentDay = schedule.find(s => s.day === selectedDay);

  return (
    <motion.div key="schedule" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {DAYS_OF_WEEK.map(day => (
          <button 
            key={day}
            onClick={() => setSelectedDay(day)}
            className={`px-4 py-2 rounded-full whitespace-nowrap font-bold text-sm transition-all ${
              selectedDay === day ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'bg-white text-gray-500 hover:bg-gray-100'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
          <Clock className="text-blue-600" /> Horário de {selectedDay}
        </h3>
        <div className="space-y-4">
          {currentDay?.classes.length ? (
            currentDay.classes.map((cls, i) => (
              <div key={i} className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
                <div className="text-sm font-bold text-gray-400 w-20">{cls.time}</div>
                <div className="h-10 w-1 bg-blue-300 rounded-full" />
                <div>
                  <p className="font-bold text-gray-900">{cls.subject}</p>
                  <p className="text-xs text-gray-500">{cls.location || 'Sala de Aula'}</p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-400 py-10">Nenhuma aula cadastrada para este dia.</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function AdminPanel({ 
  authenticated, 
  onAuthSuccess, 
  activities, 
  setActivities, 
  schedule, 
  setSchedule,
  students
}: { 
  authenticated: boolean, 
  onAuthSuccess: () => void,
  activities: Activity[],
  setActivities: (a: Activity[]) => void,
  schedule: ScheduleDay[],
  setSchedule: (s: ScheduleDay[]) => void,
  students: (StudentInfo & { id: string })[]
}) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Form states for adding activities
  const [actSubject, setActSubject] = useState<any>(SUBJECTS[0]);
  const [actDesc, setActDesc] = useState('');
  const [actType, setActType] = useState<any>('atividade');
  const [actDate, setActDate] = useState('');

  // Form states for schedule
  const [schDay, setSchDay] = useState(DAYS_OF_WEEK[0]);
  const [schSubject, setSchSubject] = useState<any>(SUBJECTS[0]);
  const [schTime, setSchTime] = useState('');

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      onAuthSuccess();
    } else {
      setError('Senha incorreta');
    }
  };

  const addActivity = () => {
    if (actDesc && actDate) {
      const newAct: Activity = {
        id: Math.random().toString(36).substr(2, 9),
        subject: actSubject,
        description: actDesc,
        type: actType,
        date: actDate
      };
      const updated = [...activities, newAct];
      setActivities(updated);
      storage.setActivities(updated);
      setActDesc('');
      setActDate('');
    }
  };

  const removeActivity = (id: string) => {
    const updated = activities.filter(a => a.id !== id);
    setActivities(updated);
    storage.setActivities(updated);
  };

  const addScheduleItem = () => {
    if (schTime) {
      const scheduleCopy = [...schedule];
      let dayIndex = scheduleCopy.findIndex(s => s.day === schDay);
      
      if (dayIndex === -1) {
        scheduleCopy.push({ day: schDay, classes: [] });
        dayIndex = scheduleCopy.length - 1;
      }

      scheduleCopy[dayIndex].classes.push({
        id: Math.random().toString(36).substr(2, 9),
        subject: schSubject,
        time: schTime
      });

      scheduleCopy[dayIndex].classes.sort((a, b) => a.time.localeCompare(b.time));

      setSchedule(scheduleCopy);
      storage.setSchedule(scheduleCopy);
      setSchTime('');
    }
  };

  const removeScheduleItem = (day: string, id: string) => {
    const scheduleCopy = schedule.map(s => {
      if (s.day === day) {
        const updatedClasses = s.classes.filter(c => c.id !== id);
        return { ...s, classes: updatedClasses };
      }
      return s;
    });
    setSchedule(scheduleCopy);
    storage.setSchedule(scheduleCopy);
  };

  const clearAllData = () => {
    if (confirm('Deseja realmente apagar TODOS os dados locais? (Isso não apaga o Banco de Dados)')) {
      storage.clearAll();
      window.location.reload();
    }
  };

  if (!authenticated) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 max-w-sm w-full">
          <div className="flex justify-center mb-6 text-blue-600">
            <Lock size={48} />
          </div>
          <h3 className="text-xl font-bold text-center mb-2">Acesso Restrito</h3>
          <p className="text-gray-500 text-sm text-center mb-6">Apenas para professores e coordenadores.</p>
          <form onSubmit={handleAuth} className="space-y-4">
            <input 
              type="password" 
              placeholder="Digite a senha" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-gray-50 p-3 rounded-xl outline-none border border-transparent focus:border-blue-500"
            />
            {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}
            <button className="w-full bg-blue-600 text-white font-bold p-3 rounded-xl">Entrar</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><Users className="text-blue-600" /> Alunos Cadastrados</h3>
        <div className="space-y-3">
          {students.length > 0 ? (
            students.map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-bold text-sm text-gray-800">{s.name}</p>
                  <p className="text-xs text-gray-500">{s.grade}ª Série</p>
                </div>
                <div className="h-2 w-2 bg-green-500 rounded-full" />
              </div>
            ))
          ) : (
            <p className="text-center text-gray-400 py-4 italic">Nenhum aluno cadastrado no momento.</p>
          )}
        </div>
      </div>

      {/* Add Activities */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-6">Cadastrar Atividade/Aula</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <select value={actSubject} onChange={(e) => setActSubject(e.target.value)} className="bg-gray-50 p-3 rounded-xl outline-none">
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={actType} onChange={(e) => setActType(e.target.value as any)} className="bg-gray-50 p-3 rounded-xl outline-none">
            <option value="atividade">Atividade</option>
            <option value="lição_de_casa">Lição de Casa</option>
            <option value="prova">Prova</option>
          </select>
          <input 
            type="text" 
            placeholder="Descrição da atividade" 
            value={actDesc}
            onChange={(e) => setActDesc(e.target.value)}
            className="md:col-span-2 bg-gray-50 p-3 rounded-xl outline-none"
          />
          <input 
            type="date" 
            value={actDate}
            onChange={(e) => setActDate(e.target.value)}
            className="bg-gray-50 p-3 rounded-xl outline-none"
          />
          <button 
            onClick={addActivity}
            className="bg-blue-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors h-12"
          >
            <Plus size={20} /> Salvar Atividade
          </button>
        </div>

        <div className="mt-8 space-y-2">
          <h4 className="font-bold text-sm text-gray-400 uppercase tracking-widest mb-4">Atividades Cadastradas</h4>
          {activities.length > 0 ? (
            activities.map(a => (
              <div key={a.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-bold text-sm">{a.description}</p>
                  <p className="text-xs text-gray-500">{a.subject} • {new Date(a.date).toLocaleDateString('pt-BR')}</p>
                </div>
                <button onClick={() => removeActivity(a.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-400 italic">Nenhuma atividade.</p>
          )}
        </div>
      </div>

      {/* Edit Schedule */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-6">Criar Horário de Aula</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <select value={schDay} onChange={(e) => setSchDay(e.target.value)} className="bg-gray-50 p-3 rounded-xl outline-none">
            {DAYS_OF_WEEK.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={schSubject} onChange={(e) => setSchSubject(e.target.value)} className="bg-gray-50 p-3 rounded-xl outline-none">
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input 
            type="time" 
            value={schTime}
            onChange={(e) => setSchTime(e.target.value)}
            className="bg-gray-50 p-3 rounded-xl outline-none"
          />
          <button 
            onClick={addScheduleItem}
            className="lg:col-span-3 bg-purple-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-purple-700 transition-colors h-12"
          >
            <Plus size={20} /> Adicionar ao Horário
          </button>
        </div>

        <div className="mt-8 space-y-6">
          <h4 className="font-bold text-sm text-gray-400 uppercase tracking-widest mb-4">Horários por Dia</h4>
          {DAYS_OF_WEEK.map(day => {
            const daySchedule = schedule.find(s => s.day === day);
            if (!daySchedule || daySchedule.classes.length === 0) return null;
            return (
              <div key={day} className="space-y-2">
                <p className="font-bold text-blue-600 text-sm">{day}</p>
                {daySchedule.classes.map(cls => (
                  <div key={cls.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                    <p className="text-sm font-medium">{cls.time} - {cls.subject}</p>
                    <button onClick={() => removeScheduleItem(day, cls.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-10">
        <button 
          onClick={clearAllData}
          className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 mx-auto"
        >
          <Trash2 size={16} /> Limpar Todos os Dados
        </button>
      </div>
    </div>
  );
}

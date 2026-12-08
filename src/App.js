import React, { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import {
  createCourse,
  updateCourse,
  cancelCourse,
  createEvent,
  createFinancialTransaction,
  createJob,
  updateJob,
  cancelJob,
  createMember,
  createScale,
  createSocialCase,
  getCurrentUser,
  getCourses,
  getDashboardSummary,
  getAdminUsers,
  getEvents,
  getFinanceSummary,
  getCultoMedia,
  createCultoMedia,
  updateCultoMedia,
  reorderCultoMedia,
  deleteCultoMedia,
  downloadCultoMediaPackage,
  getJobs,
  getMembers,
  getScales,
  getSocialCases,
  login,
  resendVerification,
  register,
  verifyEmail,
  updateMember,
  updateSocialCase,
  updateUserRole,
  AUTH_TOKEN_KEY,
  AUTH_REFRESH_TOKEN_KEY,
  logoutSession,
  getNotificationSummary,
  moderateCourse,
  moderateJob,
  enrollEvent,
  cancelEventEnrollment,
  enrollCourse,
  cancelCourseEnrollment,
  enrollJob,
  getEventEnrollments,
  getCourseEnrollments,
  getMyEnrollments,
  getJobApplications,
  updateEventEnrollment,
  updateCourseEnrollment,
  updateJobApplication,
  forgotPassword,
  resetPassword,
  changePassword,
  logoutAllSessions,
} from './services/api';

export const TRIAGE_STATUSES = ['Pendente', 'Em Atendimento', 'Aguardando retorno', 'Encaminhado', 'Concluído'];

const navigation = [
  { label: 'Dashboard', href: '/', icon: 'grid' },
  { label: 'Membros', href: '/membros', icon: 'users', adminOnly: true },
  { label: 'Eventos', href: '/eventos', icon: 'calendar' },
  { label: 'Escalas', href: '/escalas', icon: 'clipboard' },
  { label: 'Triagem Social', href: '/triagem', icon: 'heart' },
  { label: 'Empregabilidade', href: '/empregabilidade', icon: 'briefcase' },
  { label: 'Financeiro', href: '/financeiro', icon: 'wallet', adminOnly: true },
  { label: 'Mídia dos Cultos', href: '/midia', icon: 'file' },
  { label: 'Usuários & Líderes', href: '/usuarios-permissoes', icon: 'userPlus', adminOnly: true },
];

const adminOnlyPaths = ['/membros', '/financeiro', '/usuarios-permissoes'];

const routeTitles = {
  '/': 'Dashboard',
  '/membros': 'Membros da Comunidade',
  '/eventos': 'Eventos',
  '/escalas': 'Escalas de Voluntários',
  '/triagem': 'Triagem Social',
  '/triagem-social': 'Triagem Social',
  '/empregabilidade': 'Empregabilidade e Cursos',
  '/financeiro': 'Financeiro',
  '/midia': 'Mídia dos Cultos',
  '/usuarios-permissoes': 'Usuários & Permissões',
  '/login': 'Entrar',
  '/cadastro': 'Cadastrar-se',
};

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const shared = { fill: 'none', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const shapes = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
    clipboard: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4.5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2V6H9zM9 12h6M9 16h6" /></>,
    heart: <><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 14h2" /><path d="M5 5V4a2 2 0 0 1 2-2h11" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrowUp: <><path d="m7 14 5-5 5 5M12 19V9" /></>,
    arrowRight: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    chevronDown: <path d="m6 9 6 6 6-6" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
    chevronLeft: <path d="m15 18-6-6 6-6" />,
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    alert: <><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4-.1Z" /><path d="M12 9v4M12 17h.01" /></>,
    userPlus: <><path d="M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></>,
    message: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.7L7.1 10.3a16 16 0 0 0 6 6l1.9-1.9a2 2 0 0 1 1.7-.6l3 .5a2 2 0 0 1 2.3 2.6Z" />,
    filter: <><path d="M4 7h16M7 12h10M10 17h4" /><circle cx="8" cy="7" r="1.5" fill="currentColor" /><circle cx="16" cy="12" r="1.5" fill="currentColor" /></>,
    graduation: <><path d="m2 10 10-5 10 5-10 5z" /><path d="M6 12v5c3.5 3 8.5 3 12 0v-5M22 10v6" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    sparkles: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3ZM19 14l1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...shared}>{shapes[name] || shapes.grid}</svg>;
}


function getPath() {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}
function normaliseList(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
}

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'IE';
}

function sessionRoleName(role) {
  return role === 'ADMIN' ? 'Administrador' : 'Membro';
}

function sessionRoleClass(role) {
  return role === 'ADMIN' ? 'role-admin' : 'role-member';
}

function Avatar({ name, color = 'mint', small = false }) {
  return <span className={`avatar avatar-${color}${small ? ' avatar-small' : ''}`} aria-hidden="true">{initials(name)}</span>;
}

function StatusBadge({ children, tone = 'green' }) {
  return <span className={`status-badge status-${tone}`}><span className="status-dot" />{children}</span>;
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

function LoadingState({ label = 'Carregando informações...' }) {
  return <div className="loading-state" role="status"><span className="spinner" />{label}</div>;
}

function EmptyState({ title = 'Nada por aqui ainda', description = 'Quando houver informações disponíveis, elas aparecerão nesta área.' }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name="file" size={21} /></span><strong>{title}</strong><p>{description}</p></div>;
}

function useClickOutside(ref, onOutside) {
  useEffect(() => {
    function handlePointer(event) {
      if (ref.current && !ref.current.contains(event.target)) onOutside();
    }
    function handleKey(event) {
      if (event.key === 'Escape') onOutside();
    }
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [ref, onOutside]);
}

function ConnectionNotice({ error, onDismiss, onRetry, fallbackMessage = 'Os dados desta área não puderam ser atualizados.' }) {
  if (!error) return null;
  return (
    <div className="connection-notice" role="status">
      <span className="connection-icon"><Icon name="alert" size={17} /></span>
      <div><strong>Não foi possível conectar à API.</strong><span> {fallbackMessage} {error}</span></div>
      <button className="button button-secondary reconnect-button" type="button" onClick={onRetry || (() => window.location.reload())}>Tentar reconectar</button>
      <button className="icon-button notice-dismiss" type="button" aria-label="Dispensar aviso" onClick={onDismiss}><Icon name="close" size={16} /></button>
    </div>
  );
}

function Sidebar({ activePath, onNavigate, onOpenProfile, user }) {
  const displayName = user?.nome || user?.email || 'Usuário';
  return (
    <aside className="sidebar">
      <a className="brand" href="/" onClick={(event) => onNavigate(event, '/')}>
        <span className="brand-symbol"><span>IEQ</span><i /></span>
        <span className="brand-copy"><strong>IEQ Cachoeira</strong><small>Comunidade de fé</small></span>
      </a>
      <div className="sidebar-label">MENU PRINCIPAL</div>
      <nav className="sidebar-nav" aria-label="Navegação principal">
        {navigation.filter((item) => !item.adminOnly || user?.role === 'ADMIN').map((item) => (
          <a key={item.href} href={item.href} onClick={(event) => onNavigate(event, item.href)} className={`nav-link${activePath === item.href ? ' active' : ''}`} aria-label={item.label} aria-current={activePath === item.href ? 'page' : undefined}>
            <Icon name={item.icon} size={19} /><span>{item.label}</span>
          </a>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-help"><span className="help-mark"><Icon name="heart" size={17} /></span><strong>Uma comunidade<br />que cuida.</strong><span>Juntos, fazemos a diferença.</span></div>
        <button className="profile-button" type="button" aria-label={`Abrir perfil de ${displayName}`} onClick={onOpenProfile}>
          <Avatar name={displayName} color="green" />
          <span className="profile-copy"><strong>{displayName}</strong><small><span className={`role-badge ${sessionRoleClass(user?.role)}`}><span />{sessionRoleName(user?.role)}</span></small></span>
          <Icon name="more" size={18} />
        </button>
      </div>
    </aside>
  );
}

function Topbar({ title, onNavigate, setModal, onLogout, user }) {
  const date = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date());
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([
  ]);
  const profileRef = useRef(null);
  const notificationsRef = useRef(null);
  useEffect(() => {
    let active = true;
    async function loadNotifications() {
      let settings = {};
      try {
        settings = JSON.parse(window.localStorage.getItem(`ieq-settings-${user?.email}`) || '{}');
      } catch (_error) {
        settings = {};
      }
      if (settings.emailNotifications === false) {
        setNotifications((current) => current.length ? [] : current);
        return;
      }
      try {
        const summary = await getNotificationSummary();
        if (!active) return;
        const items = [];
        if (summary.triagesOpen > 0) items.push({ id: 'triages', title: 'Triagens sociais em aberto', detail: `${summary.triagesOpen} casos aguardam acompanhamento.`, href: '/triagem', read: false });
        if (summary.coursesPending > 0) items.push({ id: 'courses', title: 'Cursos aguardando moderação', detail: `${summary.coursesPending} cursos pendentes.`, href: '/empregabilidade', read: false });
        if (summary.jobsPending > 0) items.push({ id: 'jobs', title: 'Vagas aguardando moderação', detail: `${summary.jobsPending} vagas pendentes.`, href: '/empregabilidade', read: false });
        if (summary.scalesNext7Days > 0) items.push({ id: 'scales', title: 'Próximas escalas', detail: `${summary.scalesNext7Days} escalas nos próximos 7 dias.`, href: '/escalas', read: false });
        setNotifications(items);
      } catch (_error) {
        if (active) setNotifications((current) => current.length ? [] : current);
      }
    }
    loadNotifications();
    const interval = window.setInterval(loadNotifications, 60000);
    window.addEventListener('focus', loadNotifications);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', loadNotifications);
    };
  }, [user?.email]);
  useClickOutside(profileRef, () => setProfileOpen(false));
  useClickOutside(notificationsRef, () => setNotificationsOpen(false));
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const displayName = user?.nome || user?.email || 'Usuário';
  function visitNotification(notification) {
    setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, read: true } : item));
    setNotificationsOpen(false);
    onNavigate(null, notification.href);
  }
  return (
    <header className="topbar">
      <div className="topbar-title"><span className="topbar-kicker">IEQ CACHOEIRA</span><span>{title}</span></div>
      <div className="topbar-actions">
        <span className="topbar-date"><span className="date-dot" />{date}</span>
        <div className="popover-anchor" ref={notificationsRef}>
          <button className="icon-button notification-button" type="button" aria-label={`Notificações${unreadCount ? `, ${unreadCount} não lidas` : ''}`} aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((open) => !open); setProfileOpen(false); }}><Icon name="bell" size={19} />{unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}</button>
          {notificationsOpen && <section className="popover notification-popover" aria-label="Notificações recentes"><div className="popover-heading"><strong>Notificações</strong><button type="button" onClick={() => setNotifications((current) => current.map((item) => ({ ...item, read: true })))}>Marcar todas como lidas</button></div>{notifications.map((notification) => <button key={notification.id} type="button" className={`notification-item${notification.read ? '' : ' unread'}`} onClick={() => visitNotification(notification)}><span className="notification-dot" /><span><strong>{notification.title}</strong><small>{notification.detail}</small></span><Icon name="chevronRight" size={15} /></button>)}</section>}
        </div>
        <span className="topbar-divider" />
        <div className="popover-anchor" ref={profileRef}>
          <button className="quick-profile" type="button" aria-expanded={profileOpen} onClick={() => { setProfileOpen((open) => !open); setNotificationsOpen(false); }}><Avatar name={displayName} color="green" small /><span><strong>{displayName}</strong><small><span className={`role-badge ${sessionRoleClass(user?.role)}`}><span />{sessionRoleName(user?.role)}</span></small></span><Icon name="chevronDown" size={15} /></button>
          {profileOpen && <div className="popover profile-popover" role="menu"><div className="profile-menu-heading"><Avatar name={displayName} color="green" /><span><strong>{displayName}</strong><small>{user?.email}</small></span></div><button role="menuitem" type="button" onClick={() => { setProfileOpen(false); setModal({ type: 'profile', title: 'Meu perfil', user }); }}>Meu perfil</button><button role="menuitem" type="button" onClick={() => { setProfileOpen(false); setModal({ type: 'changePassword', title: 'Alterar senha' }); }}>Alterar senha</button>          <button role="menuitem" type="button" onClick={() => { setProfileOpen(false); setModal({ type: 'settings', title: 'Configurações', user }); }}>Configurações</button><button role="menuitem" type="button" onClick={() => { if (window.confirm('Encerrar todas as sessões deste usuário?')) logoutAllSessions().then(onLogout).catch(onLogout); }}>Sair de todos os dispositivos</button><button role="menuitem" type="button" onClick={onLogout}>Encerrar sessão</button></div>}
        </div>
      </div>
    </header>
  );
}

function DashboardPage({ setModal, user }) {
  const [events, setEvents] = useState([]);
  const [activities, setActivities] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    getDashboardSummary()
      .then((result) => {
        if (!active) return;
        setSummary(result?.metricas || null);
        setEvents(normaliseList(result?.proximosEventos));
        setActivities(normaliseList(result?.atividadesRecentes));
      })
      .catch((cause) => { if (active) setError(cause.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function saveEvent(values) {
    const created = await createEvent(values);
    setEvents((current) => [{ ...values, ...(created || {}), id: created?.id || Date.now() }, ...current]);
  }
  const metrics = [
    { icon: 'users', label: 'Membros ativos', value: summary?.membrosAtivos, change: 'Membros com status ativo', color: 'green' },
    { icon: 'calendar', label: 'Eventos este mês', value: summary?.eventosMes, change: 'Eventos agendados neste mês', color: 'blue' },
    { icon: 'heart', label: 'Triagens pendentes', value: summary?.triagensPendentes, change: 'Aguardando atendimento', color: 'orange' },
    { icon: 'clipboard', label: 'Voluntários escalados', value: summary?.voluntariosEscalados, change: 'Com escala futura registrada', color: 'lilac' },
  ].filter((metric) => user?.role === 'ADMIN' || metric.label !== 'Membros ativos');
  const welcomeDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date()).toLocaleUpperCase('pt-BR');

  return (
    <>
      <ConnectionNotice error={error} onDismiss={() => setError('')} fallbackMessage="As métricas do Dashboard não estão disponíveis até a reconexão." />
      <section className="welcome-panel">
        <div className="welcome-copy">
          <span className="welcome-overline"><span className="welcome-sun">✦</span> {welcomeDate}</span>
          <h1>Olá, {user?.nome || user?.email || 'Usuário'} <span>👋</span></h1>
          <p>Que bom ter você por aqui. Veja o que está acontecendo na sua comunidade.</p>
        </div>
        <div className="welcome-art" aria-hidden="true"><span className="art-halo" /><span className="art-cross">✝</span><span className="art-leaf leaf-one">⌁</span><span className="art-leaf leaf-two">⌁</span><span className="art-sparkle">✦</span></div>
        {user?.role === 'ADMIN' && <button className="button button-light welcome-button" type="button" onClick={() => setModal({ type: 'member', title: 'Novo membro' })}><Icon name="plus" size={16} /> Novo membro</button>}
      </section>

      <div className="metrics-grid">
        {metrics.map((metric) => (
          <article className="metric-card" key={metric.label}>
            <div className="metric-top"><span className={`metric-icon metric-${metric.color}`}><Icon name={metric.icon} size={19} /></span></div>
            <span className="metric-label">{metric.label}</span>
            <strong className="metric-value">{typeof metric.value === 'number' ? metric.value.toLocaleString('pt-BR') : '—'}</strong>
            <span className="metric-change">{metric.change}</span>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="panel upcoming-panel">
          <div className="panel-heading"><div><span className="eyebrow">FIQUE POR DENTRO</span><h2>Próximos eventos</h2></div><a className="text-link" href="/eventos">Ver agenda <Icon name="arrowRight" size={15} /></a></div>
          {loading && <LoadingState label="Atualizando agenda..." />}
          <div className="event-list">
            {events.length ? events.slice(0, 3).map((event, index) => {
              const date = event.date ? new Date(event.date) : null;
              const day = event.day || (date && !Number.isNaN(date.valueOf()) ? String(date.getDate()).padStart(2, '0') : '—');
              const month = event.month || (date && !Number.isNaN(date.valueOf()) ? new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(date).replace('.', '').toUpperCase() : '—');
              return <article className="event-row" key={event.id || event.title || index}><div className={`event-date event-${event.color || ['green', 'blue', 'orange'][index % 3]}`}><strong>{day}</strong><span>{month}</span></div><div className="event-info"><strong>{event.title || event.name || 'Evento da comunidade'}</strong><span><Icon name="clock" size={13} />{event.time || event.startTime || ['Domingo, 18h', 'Sábado, 19h', 'Sábado, 9h'][index]}</span></div><div className="event-location"><Icon name="pin" size={14} />{event.location || event.venue || ['Templo Principal', 'Salão de Eventos', 'Praça da Cachoeira'][index]}</div><button className="icon-button event-more" type="button" aria-label={`Detalhes de ${event.title || event.name || 'evento'}`} onClick={() => setModal({ type: 'eventDetails', title: 'Detalhes do evento', item: event })}><Icon name="more" size={17} /></button></article>;
            }) : <EmptyState title="Nenhum evento próximo" description="Cadastre um evento para preencher sua agenda." />}
          </div>
          <button className="add-event-link" type="button" onClick={() => setModal({ type: 'event', title: 'Novo evento', onSave: saveEvent })}><Icon name="plus" size={15} /> Adicionar evento</button>
        </section>

        <section className="panel activity-panel">
          <div className="panel-heading"><div><span className="eyebrow">ACONTECE NA IEQ</span><h2>Atividades recentes</h2></div><button className="icon-button" type="button" aria-label="Mais atividades" onClick={() => setModal({ type: 'activityList', title: 'Atividades recentes', activities })}><Icon name="more" size={18} /></button></div>
          {loading && <LoadingState label="Carregando atividades..." />}
          {activities.length ? <div className="activity-list">{activities.slice(0, 4).map((activity, index) => <article className="activity-row" key={activity.id || index}><span className={`activity-icon activity-${activity.color || ['mint', 'rose', 'lilac', 'amber'][index % 4]}`}><Icon name={activity.icon || ['userPlus', 'heart', 'briefcase', 'calendar'][index % 4]} size={16} /></span><div className="activity-info"><strong>{activity.title || activity.description || 'Atualização da comunidade'}</strong><span>{activity.detail || activity.name || activity.subtitle || ''}</span></div><time>{activity.time || activity.createdAt || ['há 24 min', 'há 1 hora', 'há 3 horas', 'ontem'][index]}</time></article>)}</div> : <EmptyState title="Nenhuma atividade recente" />}
          {user?.role === 'ADMIN' && <a className="activity-footer" href="/membros">Ver todas as atividades <Icon name="arrowRight" size={14} /></a>}
        </section>
      </div>

      <section className="verse-card"><span className="verse-mark">“</span><div><p>“Alegrem-se com os que se alegram; chorem com os que choram.”</p><span>ROMANOS 12:15 <i /></span></div><Icon name="sparkles" size={25} /></section>
    </>
  );
}

function MembersPage({ setModal }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Todos');
  const [page, setPage] = useState(1);
  useEffect(() => {
    let active = true;
    getMembers().then((data) => { if (active) setMembers(normaliseList(data)); })
      .catch((cause) => { if (active) setError(cause.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const filtered = useMemo(() => members.filter((member) => {
    const name = member.name || member.fullName || '';
    const matchesSearch = `${name} ${member.email || ''}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'Todos' || (filter === 'Ativos' && (member.status || 'Ativo') === 'Ativo') || (filter === 'Inativos' && member.status === 'Inativo') || (filter === 'Voluntários' && (member.role || member.access || '').toLowerCase().includes('volunt'));
    return matchesSearch && matchesFilter;
  }), [members, search, filter]);
  const pageSize = 6;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleMembers = filtered.slice((page - 1) * pageSize, page * pageSize);
  const tabs = [
    ['Todos', String(members.length)],
    ['Ativos', String(members.filter((member) => (member.status || 'Ativo').toLowerCase() === 'ativo').length)],
    ['Inativos', String(members.filter((member) => (member.status || '').toLowerCase() === 'inativo').length)],
    ['Voluntários', String(members.filter((member) => (member.role || member.access || '').toLowerCase().includes('volunt')).length)],
  ];

  async function saveMember(values, member) {
    if (member) {
      const updated = await updateMember(member.id, values);
      setMembers((current) => current.map((item) => item.id === member.id ? { ...item, ...values, ...(updated || {}) } : item));
      return;
    }
    const created = await createMember(values);
    setMembers((current) => [{ ...values, ...(created || {}), id: created?.id || Date.now() }, ...current]);
  }

  async function deactivateMember(member) {
    if (!window.confirm(`Deseja inativar ${member.name || member.fullName}?`)) return;
    try {
      const updated = await updateMember(member.id, { ...member, status: 'Inativo' });
      setMembers((current) => current.map((item) => item.id === member.id ? { ...item, status: 'Inativo', ...(updated || {}) } : item));
    } catch (cause) {
      setError(cause.message);
    }
  }

  return (
    <>
      <ConnectionNotice error={error} onDismiss={() => setError('')} />
      <SectionHeading eyebrow="NOSSA COMUNIDADE" title="Membros da Comunidade" description="Acompanhe e cuide de cada pessoa que faz parte da nossa família." action={<button className="button button-primary" type="button" onClick={() => setModal({ type: 'member', title: 'Novo membro', onSave: saveMember })}><Icon name="plus" size={17} /> Novo membro</button>} />
      <section className="panel members-panel">
        <div className="members-toolbar"><div className="filter-tabs" role="tablist" aria-label="Filtrar membros">{tabs.map(([label, count]) => <button key={label} type="button" role="tab" aria-selected={filter === label} className={`filter-tab${filter === label ? ' selected' : ''}`} onClick={() => { setFilter(label); setPage(1); }}>{label}<span>{count}</span></button>)}</div><label className="search-field"><Icon name="search" size={17} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Buscar membro..." aria-label="Buscar membro por nome ou email" /></label></div>
        {loading && <LoadingState />}
        <div className="table-scroll"><table className="members-table"><thead><tr><th><span className="checkbox" aria-hidden="true" />Nome</th><th>Email</th><th>Telefone</th><th>Status</th><th>Acesso</th><th><span className="sr-only">Ações</span></th></tr></thead><tbody>
          {visibleMembers.map((member, index) => {
            const name = member.name || member.fullName || 'Membro da IEQ';
            const status = member.status || 'Ativo';
            const role = member.role || member.access || 'Membro';
            return <tr key={member.id || member.email || index}><td><span className="member-name-cell"><span className="checkbox" aria-hidden="true" /><Avatar name={name} color={member.color || ['rose', 'blue', 'lilac', 'amber', 'mint'][index % 5]} /><strong>{name}</strong></span></td><td className="muted-cell">{member.email || '—'}</td><td className="muted-cell">{member.phone || member.telephone || '—'}</td><td><StatusBadge tone={status.toLowerCase() === 'inativo' ? 'gray' : 'green'}>{status}</StatusBadge></td><td><span className={`role-badge role-${role.toLowerCase().includes('admin') ? 'admin' : role.toLowerCase().includes('volunt') ? 'volunteer' : 'member'}`}><span />{role}</span></td><td><div className="row-actions"><button className="icon-button" type="button" aria-label={`Editar ${name}`} onClick={() => setModal({ type: 'member', title: 'Editar membro', initialValues: member, onSave: (values) => saveMember(values, member) })}><Icon name="edit" size={16} /></button><button className="icon-button" type="button" aria-label={`Inativar ${name}`} title="Inativar membro" disabled={status.toLowerCase() === 'inativo'} onClick={() => deactivateMember(member)}><Icon name="more" size={17} /></button></div></td></tr>;
          })}
        </tbody></table></div>
        {!loading && visibleMembers.length === 0 && <EmptyState title="Nenhum membro encontrado" description="Tente alterar sua busca ou os filtros selecionados." />}
        <div className="table-footer"><span>Exibindo <strong>{filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)}</strong> de <strong>{filtered.length}</strong> membros</span><div className="pagination"><button type="button" aria-label="Página anterior" disabled={page === 1} onClick={() => setPage((current) => current - 1)}><Icon name="chevronLeft" size={16} /></button>{Array.from({ length: pageCount }, (_, index) => index + 1).slice(0, 3).map((number) => <button className={page === number ? 'current' : ''} type="button" aria-label={`Página ${number}`} aria-current={page === number ? 'page' : undefined} key={number} onClick={() => setPage(number)}>{number}</button>)}{pageCount > 3 && <span>…</span>}<button type="button" aria-label="Próxima página" disabled={page === pageCount} onClick={() => setPage((current) => current + 1)}><Icon name="chevronRight" size={16} /></button></div></div>
      </section>
      <div className="members-note"><Icon name="users" size={16} /><span>Uma comunidade forte começa com relacionamentos próximos e cuidado genuíno.</span><span className="members-note-end">IEQ Cachoeira</span></div>
    </>
  );
}

function CommandPalette({ user, onNavigate, onClose }) {
  const [query, setQuery] = useState('');
  const choices = navigation
    .filter((item) => (!item.adminOnly || user?.role === 'ADMIN')
      && `${item.label} ${item.href}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="command-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="command-palette" role="dialog" aria-modal="true" aria-label="Paleta de comandos">
        <label className="command-search"><Icon name="search" size={18} /><input autoFocus aria-label="Buscar página" placeholder="Buscar página..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>ESC</kbd></label>
        <div className="command-results">
          {choices.map((item) => <button type="button" className="command-result" key={item.href} onClick={(event) => { onNavigate(event, item.href); onClose(); }}><Icon name={item.icon} size={17} /><span>{item.label}</span><kbd>{item.href}</kbd></button>)}
          {!choices.length && <p className="command-empty">Nenhuma página encontrada.</p>}
        </div>
      </section>
    </div>
  );
}

function TriagePage({ setModal }) {
  const [cases, setCases] = useState([]);
  const [members, setMembers] = useState([]);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [selectedId, setSelectedId] = useState(1);
  const [status, setStatus] = useState('Pendente');
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [filterOpen, setFilterOpen] = useState(false);
  const selectedCase = cases.find((socialCase) => String(socialCase.id) === String(selectedId)) || cases[0];
  const visibleCases = cases.filter((socialCase) => `${socialCase.name || socialCase.fullName || ''}`.toLowerCase().includes(search.toLowerCase())
    && (statusFilter === 'Todos' || (socialCase.status || 'Pendente').toLowerCase() === statusFilter.toLowerCase()));
  useEffect(() => {
    let active = true;
    Promise.allSettled([getSocialCases(), getMembers()]).then(([caseResult, memberResult]) => {
      if (!active) return;
      const failures = [];
      if (caseResult.status === 'fulfilled') {
        const remoteCases = normaliseList(caseResult.value);
        setCases(remoteCases);
        setSelectedId(remoteCases[0]?.id ?? null);
        setStatus(remoteCases[0]?.status || 'Pendente');
        setNotes(remoteCases[0]?.notes || '');
      } else failures.push(caseResult.reason.message);
      if (memberResult.status === 'fulfilled') {
        setMembers(normaliseList(memberResult.value));
        setMembersLoaded(true);
      }
      else failures.push(memberResult.reason.message);
      if (failures.length) setError(failures.join(' '));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function updateCase(extra = {}) {
    if (!selectedCase) return;
    setMessage('');
    try {
      await updateSocialCase(selectedCase.id, { status, notes, ...extra });
      const savedStatus = extra.forwarded ? 'Encaminhado' : extra.status || status;
      setStatus(savedStatus);
      setCases((current) => current.map((item) => item.id === selectedCase.id ? { ...item, status: savedStatus, notes } : item));
      setSaved(true);
      setMessage(extra.forwarded ? 'Caso encaminhado para a assistente social.' : 'Anotações salvas com sucesso.');
    } catch (cause) {
      setMessage(`Não foi possível atualizar o caso: ${cause.message}`);
    }
  }

  return (
    <>
      <ConnectionNotice error={error} onDismiss={() => setError('')} />
      <SectionHeading eyebrow="CUIDADO E ACOLHIMENTO" title="Triagem Social" description="Acompanhe cada pedido de ajuda com respeito, cuidado e confidencialidade." action={<button className="button button-primary" type="button" onClick={() => setModal({ type: 'socialCase', title: 'Nova triagem', members: membersLoaded ? members : [], onSave: async (values) => { if (!membersLoaded) throw new Error('Reconecte à API para selecionar um membro cadastrado.'); const member = members.find((item) => String(item.id) === String(values.memberId)); if (!member) throw new Error('Selecione um membro cadastrado.'); const payload = { memberId: member.id, name: member.name || member.fullName, demand: values.demand, confidential: true, status: 'Pendente' }; const created = await createSocialCase(payload); const savedCase = { ...payload, ...(created || {}), id: created?.id || Date.now() }; setCases((current) => [savedCase, ...current]); setSelectedId(savedCase.id); setStatus('Pendente'); setNotes(''); } })}><Icon name="plus" size={17} /> Nova triagem</button>} />
      <div className="lgpd-banner" role="note"><span className="lgpd-icon"><Icon name="alert" size={19} /></span><div><strong>Atenção: Confidencialidade e LGPD</strong><p>Todas as informações de triagem social contêm dados pessoais altamente sensíveis. O manuseio deve respeitar as diretrizes da Lei Geral de Proteção de Dados.</p></div><span className="lgpd-lock">DADOS SENSÍVEIS</span></div>
      <div className="triage-layout">
        <section className="panel case-list-panel"><div className="case-list-heading"><div><span className="eyebrow">ACOMPANHAMENTO</span><h2>Casos em andamento <span className="case-total">{cases.length}</span></h2></div><div className="popover-anchor"><button className="icon-button" type="button" aria-label="Filtrar casos" aria-expanded={filterOpen} onClick={() => setFilterOpen((open) => !open)}><Icon name="filter" size={18} /></button>{filterOpen && <div className="popover triage-filter-menu"><label className="form-label" htmlFor="triage-filter">Status</label><select id="triage-filter" className="modal-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>Todos</option><option>Pendente</option><option>Em atendimento</option><option>Encaminhado</option><option>Aguardando retorno</option><option>Concluído</option></select></div>}</div></div>
          <label className="search-field case-search"><Icon name="search" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome..." aria-label="Buscar por nome" /></label>
          {loading && <LoadingState label="Carregando casos..." />}
          <div className="case-list">{visibleCases.map((socialCase, index) => <button type="button" key={socialCase.id || index} className={`case-item${String(socialCase.id) === String(selectedId) ? ' selected' : ''}`} onClick={() => { setSelectedId(socialCase.id); setStatus(socialCase.status || 'Pendente'); setNotes(socialCase.notes || ''); setSaved(false); setMessage(''); }}><Avatar name={socialCase.name || socialCase.fullName} color={['rose', 'blue', 'amber', 'lilac'][index % 4]} /><span className="case-item-copy"><strong>{socialCase.name || socialCase.fullName || 'Assistido'}</strong><small>{socialCase.time || socialCase.createdAt || 'Hoje'}</small><StatusBadge tone={statusTone(socialCase.status)}>{socialCase.status || 'Pendente'}</StatusBadge></span><Icon name="chevronRight" size={16} /></button>)}</div>
          {!loading && visibleCases.length === 0 && <EmptyState title="Nenhum caso encontrado" />}
          <button className="case-history-link" type="button" onClick={() => setModal({ type: 'caseHistory', title: 'Histórico de atendimentos', cases })}><Icon name="clock" size={15} /> Ver histórico de atendimentos</button>
        </section>
        {selectedCase ? <section className="panel case-detail-panel"><div className="case-detail-header"><div><span className="eyebrow">DETALHES DO ATENDIMENTO</span><div className="case-title-row"><h2>{selectedCase.name || selectedCase.fullName}</h2><StatusBadge tone={statusTone(status)}>{status}</StatusBadge></div><span className="case-opened"><Icon name="clock" size={14} />Solicitação recebida {selectedCase.time || selectedCase.createdAt || 'hoje'}</span></div><button className="icon-button" type="button" aria-label="Mais opções do caso" onClick={() => setModal({ type: 'caseDetails', title: 'Dados do atendimento', item: selectedCase })}><Icon name="more" size={19} /></button></div>
          <div className="detail-divider" />
          <div className="case-section-title"><span className="case-section-icon"><Icon name="heart" size={16} /></span><div><h3>Demandas e Necessidades Declaradas</h3><span>Informações compartilhadas pelo assistido</span></div></div>
          <div className="demand-note"><span>“</span><p>{selectedCase.demand || selectedCase.description || 'O assistido solicitou acolhimento e orientação da equipe de assistência social.'}</p></div>
          <label className="form-label" htmlFor="triage-status">Atualizar status de atendimento</label><div className="select-wrap"><select id="triage-status" value={status} onChange={(event) => { const nextStatus = event.target.value; setStatus(nextStatus); setSaved(false); updateCase({ status: nextStatus }); }}><option>Pendente</option><option>Em Atendimento</option><option>Encaminhado</option><option>Concluído</option></select><Icon name="chevronDown" size={16} /></div>
          <label className="form-label notes-label" htmlFor="triage-notes">Notas internas <span>Visíveis apenas para a equipe autorizada</span></label><textarea id="triage-notes" className="notes-input" rows="3" value={notes} onChange={(event) => { setNotes(event.target.value); setSaved(false); }} placeholder="Registre observações importantes sobre o atendimento..." />
          {message && <p className={`inline-message${message.startsWith('Não') ? ' inline-error' : ''}`} role="status">{message}</p>}
          <div className="case-actions"><button className="button button-secondary" type="button" onClick={() => updateCase()} disabled={saved}><Icon name={saved ? 'check' : 'file'} size={16} />{saved ? 'Notas salvas' : 'Salvar notas'}</button><button className="button button-primary" type="button" onClick={() => updateCase({ forwarded: true })}><Icon name="send" size={16} /> Encaminhar para Assistente Social</button></div>
        </section> : <section className="panel case-detail-panel"><EmptyState title="Selecione um atendimento" /></section>}
      </div>
      <div className="privacy-footer"><Icon name="heart" size={16} /><span>O cuidado começa com a escuta. Obrigado por tratar cada história com dignidade e carinho.</span><strong>ACESSO RESTRITO</strong></div>
    </>
  );
}

function statusTone(value = '') {
  const statusValue = value.toLowerCase();
  if (statusValue.includes('conclu')) return 'green';
  if (statusValue.includes('atendimento')) return 'blue';
  if (statusValue.includes('retorno')) return 'orange';
  if (statusValue.includes('pendente')) return 'orange';
  return 'gray';
}

function EmploymentPage({ setModal, user }) {
  const [tab, setTab] = useState('courses');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [filterOpen, setFilterOpen] = useState(false);
  const [courses, setCourses] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [pendingCourses, setPendingCourses] = useState([]);
  const [pendingJobs, setPendingJobs] = useState([]);
  const [userEnrollments, setUserEnrollments] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const isAdmin = user?.role === 'ADMIN';
  useEffect(() => {
    let active = true;
    const requests = [getCourses(), getJobs()];
    if (isAdmin) requests.push(getCourses({ status: 'Pendente' }), getJobs({ status: 'Pendente' }));
    else requests.push(getMyEnrollments());
    Promise.allSettled(requests)
      .then((results) => {
        if (!active) return;
        const failures = [];
        const [courseResult, jobResult, thirdResult, fourthResult] = results;
        if (courseResult.status === 'fulfilled') setCourses(normaliseList(courseResult.value));
        else failures.push(courseResult.reason.message);
        if (jobResult.status === 'fulfilled') setJobs(normaliseList(jobResult.value));
        else failures.push(jobResult.reason.message);
        if (isAdmin) {
          if (thirdResult?.status === 'fulfilled') setPendingCourses(normaliseList(thirdResult.value));
          else if (thirdResult?.status === 'rejected') failures.push(thirdResult.reason.message);
          if (fourthResult?.status === 'fulfilled') setPendingJobs(normaliseList(fourthResult.value));
          else if (fourthResult?.status === 'rejected') failures.push(fourthResult.reason.message);
        } else if (thirdResult?.status === 'fulfilled') {
          const enrollments = thirdResult.value?.courses || [];
          setUserEnrollments(Object.fromEntries(enrollments.map((enrollment) => [
            enrollment.courseId,
            { id: enrollment.id, status: enrollment.status },
          ])));
        } else if (thirdResult?.status === 'rejected') {
          failures.push(thirdResult.reason.message);
        }
        if (failures.length) setError(failures.join(' '));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isAdmin]);
  async function reviewOpportunity(type, item, status) {
    let reason;
    if (status === 'Rejeitado') {
      reason = window.prompt('Informe o motivo da rejeição:');
      if (!reason?.trim()) return;
    }
    try {
      const updated = type === 'course'
        ? await moderateCourse(item.id, status, reason)
        : await moderateJob(item.id, status, reason);
      if (type === 'course') {
        setPendingCourses((current) => current.filter((entry) => entry.id !== item.id));
        if (status === 'Aprovado') setCourses((current) => [updated, ...current.filter((entry) => entry.id !== item.id)]);
      } else {
        setPendingJobs((current) => current.filter((entry) => entry.id !== item.id));
        if (status === 'Aprovado') setJobs((current) => [updated, ...current.filter((entry) => entry.id !== item.id)]);
      }
    } catch (cause) {
      setError(cause.message);
    }
  }
  async function enroll(item, type) {
    try {
      const enrollment = await (type === 'course' ? enrollCourse(item.id) : enrollJob(item.id));
      if (type === 'course' && enrollment?.id) {
        setUserEnrollments((current) => ({ ...current, [item.id]: { id: enrollment.id, status: enrollment.status } }));
      }
      setError('');
      window.alert(type === 'course' ? 'Inscrição enviada para análise.' : 'Candidatura enviada para análise.');
    } catch (cause) {
      setError(cause.message);
    }
  }
  async function cancelCourseRegistration(course) {
    const enrollment = userEnrollments[course.id];
    if (!enrollment?.id) return;
    try {
      await cancelCourseEnrollment(course.id, enrollment.id);
      setUserEnrollments((current) => ({
        ...current,
        [course.id]: { ...current[course.id], status: 'Cancelada' },
      }));
    } catch (cause) {
      setError(cause.message);
    }
  }
  async function saveCourse(values) {
    const payload = {
      title: values.title,
      category: values.category,
      description: values.description,
      startDate: values.startDate,
      endDate: values.endDate,
    };
    if (values.id) {
      const updated = await updateCourse(values.id, payload);
      setCourses((current) => current.map((course) => course.id === updated.id ? { ...course, ...updated, canEdit: true } : course));
      return;
    }
    const created = await createCourse(payload);
    setCourses((current) => [{ ...payload, ...(created || {}), id: created?.id || Date.now(), status: 'Pendente', category: payload.category || 'CURSO LOCAL', canEdit: !isAdmin }, ...current]);
  }
  async function saveJob(values) {
    const payload = {
      title: values.title,
      company: values.company,
      description: values.description,
      requirements: values.requirements,
    };
    if (values.id) {
      const updated = await updateJob(values.id, payload);
      setJobs((current) => current.map((job) => job.id === updated.id ? { ...job, ...updated, canEdit: true } : job));
      return;
    }
    const created = await createJob(payload);
    setJobs((current) => [{ ...payload, ...(created || {}), id: created?.id || Date.now(), status: 'Pendente', canEdit: !isAdmin }, ...current]);
  }
  async function cancelProposal(type, item) {
    if (!window.confirm(`Cancelar a proposta "${item.title}"?`)) return;
    try {
      if (type === 'course') {
        await cancelCourse(item.id);
        setCourses((current) => current.filter((course) => course.id !== item.id));
      } else {
        await cancelJob(item.id);
        setJobs((current) => current.filter((job) => job.id !== item.id));
      }
    } catch (cause) {
      setError(cause.message);
    }
  }
  const items = tab === 'courses' ? courses : jobs;
  const visibleCourses = statusFilter === 'Todos' ? courses : courses.filter((course) => (course.status || 'Aprovado').toLowerCase() === statusFilter.toLowerCase());
  const visibleJobs = statusFilter === 'Todos' ? jobs : jobs.filter((job) => (job.status || 'Aprovado').toLowerCase() === statusFilter.toLowerCase());
  const visibleItems = tab === 'courses' ? visibleCourses : visibleJobs;

  return (
    <>
      <ConnectionNotice error={error} onDismiss={() => setError('')} />
      <SectionHeading eyebrow="OPORTUNIDADES PARA CRESCER" title="Empregabilidade e Cursos" description="Conectando talentos a novas oportunidades de trabalho e aprendizado." action={<button className="button button-primary" type="button" onClick={() => setModal({ type: tab === 'courses' ? 'course' : 'job', title: tab === 'courses' ? 'Novo curso' : 'Nova vaga', onSave: tab === 'courses' ? saveCourse : saveJob })}><Icon name="plus" size={17} /> {tab === 'courses' ? 'Novo curso' : 'Nova vaga'}</button>} />
      <div className="employment-intro"><span className="employment-intro-icon"><Icon name="graduation" size={22} /></span><div><strong>Oportunidades que transformam histórias</strong><p>Encontre cursos e vagas preparados para fortalecer a comunidade.</p></div><div className="employment-stats"><span><strong>{jobs.length}</strong> vagas abertas</span><i /><span><strong>{courses.length}</strong> cursos locais</span></div></div>
      {isAdmin && <section className="panel moderation-queue" aria-label="Fila de moderação">
        <div className="panel-heading"><div><span className="eyebrow">REVISÃO ADMINISTRATIVA</span><h2>Fila de moderação <span className="case-total">{pendingCourses.length + pendingJobs.length}</span></h2></div></div>
        {pendingCourses.length + pendingJobs.length === 0
          ? <EmptyState title="Nenhuma proposta pendente" description="Novos cursos e vagas enviados pela comunidade aparecerão aqui." />
          : <div className="moderation-queue-list">
            {[...pendingCourses.map((item) => ({ ...item, moderationType: 'course' })), ...pendingJobs.map((item) => ({ ...item, moderationType: 'job' }))].map((item) => (
              <article className="moderation-queue-item" key={`${item.moderationType}-${item.id}`}>
                <div><StatusBadge tone="orange">Pendente</StatusBadge><h3>{item.title || item.name}</h3><p>{item.description}</p><small>{item.moderationType === 'course' ? 'Curso' : 'Vaga'}</small></div>
                <div className="moderation-queue-actions">
                  <button className="button button-primary" type="button" onClick={() => reviewOpportunity(item.moderationType, item, 'Aprovado')}>Aprovar</button>
                  <button className="button button-secondary" type="button" onClick={() => reviewOpportunity(item.moderationType, item, 'Rejeitado')}>Rejeitar</button>
                </div>
              </article>
            ))}
          </div>}
      </section>}
      <section className="panel opportunities-panel"><div className="opportunity-toolbar"><div className="opportunity-tabs" role="tablist" aria-label="Tipo de oportunidade"><button role="tab" aria-selected={tab === 'jobs'} className={`opportunity-tab${tab === 'jobs' ? ' active' : ''}`} type="button" onClick={() => setTab('jobs')}><Icon name="briefcase" size={17} />Vagas de emprego<span>{jobs.length}</span></button><button role="tab" aria-selected={tab === 'courses'} className={`opportunity-tab${tab === 'courses' ? ' active' : ''}`} type="button" onClick={() => setTab('courses')}><Icon name="graduation" size={17} />Cursos locais<span>{courses.length}</span></button></div><div className="popover-anchor"><button className="button button-filter" type="button" aria-expanded={filterOpen} onClick={() => setFilterOpen((open) => !open)}><Icon name="filter" size={16} /> Filtrar</button>{filterOpen && <div className="popover triage-filter-menu"><label className="form-label" htmlFor="opportunity-filter">Moderação</label><select id="opportunity-filter" className="modal-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>Todos</option><option>Aprovado</option><option>Pendente</option><option>Rejeitado</option></select></div>}</div></div>
        {loading && <LoadingState label="Buscando oportunidades..." />}
        {visibleItems.length ? (
          tab === 'courses' ? (
            <div className="course-grid">
              {visibleCourses.map((course, index) => (
                <article className="course-card" key={course.id || index}>
                  <div className={`course-art course-art-${course.color || ['green', 'blue', 'orange', 'rose'][index % 4]}`}>
                    <span className="course-symbol"><Icon name={course.icon || ['clipboard', 'grid', 'users', 'heart'][index % 4]} size={26} /></span>
                    <span className="course-art-dots">✦ &nbsp; ·</span>
                    <span className="course-category">{course.category || 'CURSO LOCAL'}</span>
                  </div>
                  <div className="course-card-content">
                    <div className="course-card-top"><StatusBadge tone={(course.status || 'Aprovado').toLowerCase() === 'pendente' ? 'orange' : 'green'}>{course.status || 'Aprovado'}</StatusBadge></div>
                    <h3>{course.title || course.name || 'Curso da comunidade'}</h3>
                    <p>{course.description || 'Uma oportunidade de aprendizado e desenvolvimento para a nossa comunidade.'}</p>
                    <div className="course-date"><Icon name="calendar" size={15} />{course.dates || course.period || 'Inscrições abertas'}</div>
                    {isAdmin && <button className="course-manage" type="button" onClick={() => setModal({ type: 'registrations', resource: 'course', title: 'Inscrições do curso', item: course })}>Gerenciar inscrições <Icon name="arrowRight" size={15} /></button>}
                    {!isAdmin && course.canEdit && <div className="proposal-actions"><button className="button button-secondary" type="button" onClick={() => setModal({ type: 'course', title: 'Editar proposta de curso', initialValues: course, onSave: (values) => saveCourse({ ...values, id: course.id }) })}>Editar proposta</button><button className="button button-secondary" type="button" onClick={() => cancelProposal('course', course)}>Cancelar proposta</button></div>}
                    {!isAdmin && course.status === 'Aprovado' && (userEnrollments[course.id]
                      ? userEnrollments[course.id].status === 'Cancelada'
                        ? <StatusBadge>Inscrição cancelada</StatusBadge>
                        : <button className="button button-secondary" type="button" onClick={() => cancelCourseRegistration(course)}>Cancelar inscrição</button>
                      : <button className="button button-secondary" type="button" onClick={() => enroll(course, 'course')}>Inscrever-se</button>)}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="job-list">
              {visibleJobs.map((job, index) => (
                <article className="job-card" key={job.id || index}>
                  <span className={`job-icon job-${job.color || ['blue', 'orange', 'rose'][index % 3]}`}><Icon name="briefcase" size={20} /></span>
                  <div className="job-content"><span className="job-posted">{job.posted || 'Oportunidade aberta'}</span><h3>{job.title || job.name || 'Vaga de emprego'}</h3><p>{job.company || job.employer || 'Empresa parceira'}</p></div>
                  <span className="job-type">{job.status || 'Pendente'}</span>
                  {isAdmin && <button className="button button-secondary" type="button" onClick={() => setModal({ type: 'registrations', resource: 'job', title: 'Candidaturas da vaga', item: job })}>Gerenciar inscrições <Icon name="arrowRight" size={15} /></button>}
                  {!isAdmin && job.canEdit && <div className="proposal-actions"><button className="button button-secondary" type="button" onClick={() => setModal({ type: 'job', title: 'Editar proposta de vaga', initialValues: job, onSave: (values) => saveJob({ ...values, id: job.id }) })}>Editar proposta</button><button className="button button-secondary" type="button" onClick={() => cancelProposal('job', job)}>Cancelar proposta</button></div>}
                  {!isAdmin && job.status === 'Aprovado' && <button className="button button-primary" type="button" onClick={() => enroll(job, 'job')}>Candidatar-se</button>}
                </article>
              ))}
            </div>
          )
        ) : <EmptyState title={items.length ? 'Nenhum resultado para este filtro' : tab === 'courses' ? 'Nenhum curso disponível' : 'Nenhuma vaga disponível'} description="Altere o filtro ou cadastre uma nova oportunidade." />}
      </section>
      <div className="employment-footer"><span><Icon name="heart" size={16} />Cada oportunidade abre um novo caminho.</span><a href="/membros">Conheça a comunidade <Icon name="arrowRight" size={14} /></a></div>
    </>
  );
}

function EventsPage({ setModal, user }) {
  const [events, setEvents] = useState([]);
  const [userEnrollments, setUserEnrollments] = useState({});
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const requests = [getEvents()];
    if (user?.role !== 'ADMIN') requests.push(getMyEnrollments());
    Promise.allSettled(requests).then(([eventsResult, enrollmentsResult]) => {
      if (!active) return;
      const failures = [];
      if (eventsResult.status === 'fulfilled') setEvents(normaliseList(eventsResult.value));
      else failures.push(eventsResult.reason.message);
      if (enrollmentsResult?.status === 'fulfilled') {
        setUserEnrollments(Object.fromEntries((enrollmentsResult.value?.events || []).map((enrollment) => [
          enrollment.eventId,
          { id: enrollment.id, status: enrollment.status },
        ])));
      } else if (enrollmentsResult?.status === 'rejected') failures.push(enrollmentsResult.reason.message);
      if (failures.length) setError(failures.join(' '));
      setLoading(false);
    });
    return () => { active = false; };
  }, [user?.role]);
  async function saveEvent(values) {
    const created = await createEvent(values);
    setEvents((current) => [{ ...values, ...(created || {}), id: created?.id || Date.now() }, ...current]);
  }
  function openEventDetails(event) {
    setModal({
      type: 'eventDetails',
      title: 'Detalhes do evento',
      item: event,
      initialEnrollment: userEnrollments[event.id] || null,
      onEnroll: async () => {
        const enrollment = await enrollEvent(event.id);
        setUserEnrollments((current) => ({ ...current, [event.id]: { id: enrollment.id, status: enrollment.status } }));
        return enrollment;
      },
      onCancelEnrollment: async (enrollmentId) => {
        await cancelEventEnrollment(event.id, enrollmentId);
        setUserEnrollments((current) => ({ ...current, [event.id]: { ...current[event.id], status: 'Cancelada' } }));
      },
    });
  }
  const monthTitle = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(month);
  const monthEvents = events.filter((event) => {
    if (!event.date) return true;
    const date = new Date(event.date);
    return !Number.isNaN(date.valueOf()) && date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear();
  });
  return <>
    <ConnectionNotice error={error} onDismiss={() => setError('')} />
    <SectionHeading
      eyebrow="VIDA EM COMUNIDADE"
      title="Eventos"
      description="Celebrações, encontros e momentos especiais da nossa igreja."
      action={user?.role === 'ADMIN' ? <button className="button button-primary" type="button" onClick={() => setModal({ type: 'event', title: 'Novo evento', onSave: saveEvent })}><Icon name="plus" size={17} /> Novo evento</button> : null}
    />
    <section className="panel calendar-panel">
      <div className="calendar-toolbar">
        <div><span className="eyebrow">AGENDA DA COMUNIDADE</span><h2>{monthTitle}</h2></div>
        <div className="calendar-controls">
          <button className="icon-button" type="button" aria-label="Mês anterior" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}><Icon name="chevronLeft" size={17} /></button>
          <button className="button button-secondary" type="button" onClick={() => setMonth(new Date())}>Hoje</button>
          <button className="icon-button" type="button" aria-label="Próximo mês" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}><Icon name="chevronRight" size={17} /></button>
        </div>
      </div>
      {loading && <LoadingState />}
      {monthEvents.length ? <div className="full-event-list">{monthEvents.map((event, index) => (
        <article className="full-event-row" key={event.id || index}>
          <div className={`event-date event-${event.color || ['green', 'blue', 'orange'][index % 3]}`}>
            <strong>{event.day || (event.date ? String(new Date(event.date).getDate()).padStart(2, '0') : ['12', '18', '25'][index % 3])}</strong>
            <span>{event.month || new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(month).replace('.', '').toUpperCase()}</span>
          </div>
          <div className="full-event-main">
            <h3>{event.title || event.name || 'Evento da comunidade'}</h3>
            <div><span><Icon name="clock" size={14} />{event.time || event.startTime || 'Domingo, 18h'}</span><span><Icon name="pin" size={14} />{event.location || 'Templo Principal'}</span></div>
          </div>
          <StatusBadge>Confirmado</StatusBadge>
          <button className="icon-button" type="button" aria-label={`Detalhes de ${event.title || 'evento'}`} onClick={() => openEventDetails(event)}><Icon name="more" size={18} /></button>
          {user?.role === 'ADMIN' && <button className="button button-secondary" type="button" onClick={() => setModal({ type: 'registrations', resource: 'event', title: 'Inscrições do evento', item: event })}>Inscrições</button>}
        </article>
      ))}</div> : <EmptyState title="Sua agenda está vazia" description="Adicione o primeiro evento da comunidade." />}
    </section>
  </>;
}

function ScalesPage({ setModal, onNavigate, user }) {
  const isAdmin = user?.role === 'ADMIN';
  const [scales, setScales] = useState([]);
  const [members, setMembers] = useState([]);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [remoteLoaded, setRemoteLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const requests = [getScales()];
    if (isAdmin) requests.push(getMembers());
    Promise.allSettled(requests).then(([scaleResult, memberResult]) => {
      if (!active) return;
      const failures = [];
      if (scaleResult.status === 'fulfilled') {
        setScales(normaliseList(scaleResult.value));
        setRemoteLoaded(true);
      } else failures.push(scaleResult.reason.message);
      if (memberResult?.status === 'fulfilled') {
        setMembers(normaliseList(memberResult.value));
        setMembersLoaded(true);
      }
      else if (memberResult?.status === 'rejected') failures.push(memberResult.reason.message);
      if (failures.length) setError(failures.join(' '));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isAdmin]);
  async function saveScale(values) {
    if (!membersLoaded) throw new Error('Reconecte à API para confirmar o status do voluntário.');
    const volunteer = members.find((member) => String(member.id) === String(values.volunteer));
    if (!volunteer || (volunteer.status || 'Ativo').toLowerCase() !== 'ativo') {
      throw new Error('Selecione um voluntário ativo para a escala.');
    }
    const conflict = scales.some((scale) => (
      (String(scale.volunteerId || scale.volunteer) === String(values.volunteer) || scale.volunteer === (volunteer.name || volunteer.fullName))
      && new Date(scale.date).getTime() === new Date(values.date).getTime()
    ));
    if (conflict) throw new Error('Este voluntário já possui uma escala nesse horário.');
    const payload = { ministry: values.ministry, date: values.date, memberId: volunteer.id, volunteer: volunteer.name || volunteer.fullName };
    const created = await createScale(payload);
    setScales((current) => [{ ...payload, ...(created || {}), id: created?.id || Date.now(), status: 'Confirmada' }, ...current]);
    setRemoteLoaded(true);
  }
  const sampleScales = remoteLoaded ? scales : [];
  return <><ConnectionNotice error={error} onDismiss={() => setError('')} /><SectionHeading eyebrow="SERVIR COM ALEGRIA" title="Escalas de Voluntários" description="Organize equipes e acompanhe quem está servindo em cada encontro." action={isAdmin ? <button className="button button-primary" type="button" onClick={() => setModal({ type: 'scale', title: 'Nova escala', members: membersLoaded ? members.filter((member) => (member.status || 'Ativo').toLowerCase() === 'ativo') : [], onSave: saveScale })}><Icon name="plus" size={17} /> Nova escala</button> : null} /><div className="metrics-grid scales-metrics">{isAdmin && <article className="metric-card"><div className="metric-top"><span className="metric-icon metric-lilac"><Icon name="users" size={18} /></span><span className="metric-trend">ESTE MÊS</span></div><span className="metric-label">Voluntários ativos</span><strong className="metric-value">{members.filter((member) => (member.status || 'Ativo').toLowerCase() === 'ativo').length}</strong><span className="metric-change">Membros disponíveis</span></article>}<article className="metric-card"><div className="metric-top"><span className="metric-icon metric-green"><Icon name="check" size={18} /></span><span className="metric-trend">{sampleScales.length ? 'ATIVAS' : '0'}</span></div><span className="metric-label">Escalas cadastradas</span><strong className="metric-value">{sampleScales.length}</strong><span className="metric-change">Equipes confirmadas</span></article><article className="metric-card"><div className="metric-top"><span className="metric-icon metric-blue"><Icon name="calendar" size={18} /></span></div><span className="metric-label">Próximo compromisso</span><strong className="metric-value metric-date-value">{sampleScales.length ? '12' : '—'} <small>OUT</small></strong><span className="metric-change">Confira o calendário</span></article><article className="metric-card"><div className="metric-top"><span className="metric-icon metric-orange"><Icon name="heart" size={18} /></span></div><span className="metric-label">Ministérios ativos</span><strong className="metric-value">{new Set(scales.map((scale) => scale.ministry || scale.name)).size || '04'}</strong><span className="metric-change">Equipes em serviço</span></article></div><section className="panel scales-panel"><div className="panel-heading"><div><span className="eyebrow">EQUIPE EM SERVIÇO</span><h2>Próximas escalas</h2></div><button className="button button-secondary" type="button" onClick={() => onNavigate(null, '/eventos')}><Icon name="calendar" size={15} /> Ver calendário</button></div>{loading && <LoadingState />}{sampleScales.length ? <div className="scale-list">{sampleScales.map((scale, index) => { const key = scale.id || index; const expanded = expandedId === key; return <article className={`scale-row${expanded ? ' scale-expanded' : ''}`} key={key}><span className={`scale-icon scale-${scale.color || 'mint'}`}><Icon name="users" size={18} /></span><div><strong>{scale.name || scale.ministry || scale.title || 'Equipe voluntária'}</strong><span>{scale.event || scale.date || 'Culto da comunidade · 18h'}</span>{expanded && <span className="scale-detail">Voluntários: {scale.volunteer || scale.people || scale.volunteers?.map((person) => person.name || person).join(', ') || 'A confirmar'}</span>}</div><span className="scale-people">{scale.people || `${scale.volunteers?.length || 1} voluntário(s)`}</span><StatusBadge>{scale.status || 'Completa'}</StatusBadge><button className="icon-button" type="button" aria-label={`${expanded ? 'Recolher' : 'Ver'} escala ${scale.name || scale.ministry || ''}`} aria-expanded={expanded} onClick={() => setExpandedId(expanded ? null : key)}><Icon name={expanded ? 'chevronDown' : 'chevronRight'} size={16} /></button></article>; })}</div> : <EmptyState title="Nenhuma escala planejada" />}</section></>;
}

function CultoMediaPage({ user }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [dataExpiracao, setDataExpiracao] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [editingImageUrl, setEditingImageUrl] = useState('');
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    let active = true;
    getCultoMedia()
      .then((result) => { if (active) setItems(normaliseList(result)); })
      .catch((cause) => { if (active) setError(cause.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const activeItems = items.filter((item) => item.ativo && (!item.dataExpiracao || new Date(item.dataExpiracao) >= new Date()));

  function resetForm() {
    setEditingId(null);
    setFormOpen(false);
    setTitulo('');
    setDescricao('');
    setDataExpiracao('');
    setImageUrl('');
    setFile(null);
    setEditingImageUrl('');
  }

  function editItem(item) {
    setEditingId(item.id);
    setTitulo(item.titulo);
    setDescricao(item.descricao || '');
    setDataExpiracao(item.dataExpiracao ? new Date(item.dataExpiracao).toISOString().slice(0, 10) : '');
    setImageUrl('');
    setEditingImageUrl(item.imageUrl);
    setFile(null);
    setFormOpen(true);
    setError('');
    setMessage('');
  }

  async function saveMedia(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    const payload = new FormData();
    payload.append('titulo', titulo.trim());
    payload.append('descricao', descricao.trim());
    payload.append('dataExpiracao', dataExpiracao);
    if (file) payload.append('file', file);
    else if (!editingId || imageUrl.trim()) payload.append('imageUrl', imageUrl.trim());
    try {
      const saved = editingId
        ? await updateCultoMedia(editingId, payload)
        : await createCultoMedia(payload);
      setItems((current) => {
        const updated = editingId
          ? current.map((item) => item.id === saved.id ? saved : item)
          : [...current, saved];
        return updated.sort((first, second) => first.ordem - second.ordem || new Date(first.createdAt) - new Date(second.createdAt));
      });
      setMessage(editingId ? 'Arte atualizada.' : 'Arte adicionada.');
      resetForm();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }

  async function moveItem(index, direction) {
    const next = [...items];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    try {
      setError('');
      const updated = await reorderCultoMedia(next.map((item) => item.id));
      setItems(normaliseList(updated));
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function toggleActive(item) {
    try {
      setError('');
      const updated = await updateCultoMedia(item.id, { ativo: !item.ativo });
      setItems((current) => current.map((record) => record.id === item.id ? updated : record));
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function removeItem(item) {
    if (!window.confirm(`Deseja excluir a arte "${item.titulo}"?`)) return;
    try {
      setError('');
      await deleteCultoMedia(item.id);
      setItems((current) => current.filter((record) => record.id !== item.id));
      if (editingId === item.id) resetForm();
      setMessage('Arte excluída.');
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function downloadPackage() {
    setDownloading(true);
    setError('');
    setMessage('');
    try {
      const blob = await downloadCultoMediaPackage();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `culto-ieq-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Pacote do culto baixado com sucesso.');
    } catch (cause) {
      setError(cause.message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <ConnectionNotice error={error} onDismiss={() => setError('')} />
      <SectionHeading
        eyebrow="COMUNICAÇÃO E PROJEÇÃO"
        title="Mídia dos Cultos"
        description="Artes e avisos organizados na ordem de exibição do culto."
        action={<button className="button button-primary media-download-button" type="button" disabled={downloading || activeItems.length === 0} onClick={downloadPackage}>{downloading ? <><span className="spinner spinner-light" /> Preparando pacote...</> : 'Baixar Pacote do Culto (.zip)'}</button>}
      />
      <div className="media-summary"><strong>{activeItems.length}</strong><span>arte{activeItems.length === 1 ? '' : 's'} ativa{activeItems.length === 1 ? '' : 's'} no pacote</span></div>
      {message && <p className="media-feedback" role="status">{message}</p>}
      {isAdmin && <div className="media-admin-actions"><button className="button button-secondary" type="button" onClick={() => { setEditingId(null); setTitulo(''); setDescricao(''); setDataExpiracao(''); setImageUrl(''); setFile(null); setEditingImageUrl(''); setFormOpen((open) => !open); }}>{formOpen && !editingId ? 'Cancelar' : 'Adicionar arte'}</button></div>}
      {isAdmin && formOpen && (
        <form className="panel media-form" onSubmit={saveMedia}>
          <div className="panel-heading"><div><span className="eyebrow">GERENCIAR ARTES</span><h2>{editingId ? 'Editar arte' : 'Nova arte'}</h2></div></div>
          <label className="form-label" htmlFor="media-title">Título</label>
          <input id="media-title" className="modal-input" value={titulo} maxLength={160} required onChange={(event) => setTitulo(event.target.value)} />
          <label className="form-label" htmlFor="media-description">Descrição (opcional)</label>
          <textarea id="media-description" className="modal-input media-description-input" value={descricao} maxLength={1000} onChange={(event) => setDescricao(event.target.value)} />
          <label className="form-label" htmlFor="media-upload">Imagem (JPEG, PNG ou WebP, até 10 MB)</label>
          <input id="media-upload" className="modal-input media-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { setFile(event.target.files?.[0] || null); if (event.target.files?.[0]) setImageUrl(''); }} />
          <label className="form-label" htmlFor="media-image-url">ou URL HTTPS da imagem</label>
          <input id="media-image-url" className="modal-input" type="url" inputMode="url" placeholder="https://..." value={imageUrl} onChange={(event) => { setImageUrl(event.target.value); setFile(null); }} />
          <label className="form-label" htmlFor="media-expiration">Data de expiração (opcional)</label>
          <input id="media-expiration" className="modal-input" type="date" value={dataExpiracao} onChange={(event) => setDataExpiracao(event.target.value)} />
          {(previewUrl || (editingId && (imageUrl || editingImageUrl))) && <img className="media-form-preview" src={previewUrl || imageUrl || editingImageUrl} alt="Prévia da arte" />}
          {error && <p className="media-feedback media-error" role="alert">{error}</p>}
          <div className="media-form-actions"><button className="button button-secondary" type="button" onClick={resetForm}>Cancelar</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Adicionar arte'}</button></div>
        </form>
      )}
      {loading && <LoadingState label="Carregando artes..." />}
      {!loading && items.length === 0 && <EmptyState title="Nenhuma arte cadastrada" description="As artes ativas para projeção aparecerão aqui." />}
      {!loading && items.length > 0 && (
        <section className="media-grid" aria-label="Artes dos cultos">
          {items.map((item, index) => {
            const active = item.ativo && (!item.dataExpiracao || new Date(item.dataExpiracao) >= new Date());
            return (
              <article className={`panel media-card${active ? '' : ' media-card-inactive'}`} key={item.id}>
                <img className="media-card-image" src={item.imageUrl} alt={item.titulo} loading="lazy" />
                <div className="media-card-content">
                  <div className="media-card-title"><strong>{item.titulo}</strong><span className={`media-status${active ? '' : ' media-status-paused'}`}>{active ? 'Ativa' : item.ativo ? 'Expirada' : 'Pausada'}</span></div>
                  {item.descricao && <p>{item.descricao}</p>}
                  {item.dataExpiracao && <small>Expira em {new Date(item.dataExpiracao).toLocaleDateString('pt-BR')}</small>}
                  {isAdmin && <div className="media-card-actions">
                    <button className="button button-secondary" type="button" aria-label={`Mover ${item.titulo} para cima`} disabled={index === 0} onClick={() => moveItem(index, -1)}>↑</button>
                    <button className="button button-secondary" type="button" aria-label={`Mover ${item.titulo} para baixo`} disabled={index === items.length - 1} onClick={() => moveItem(index, 1)}>↓</button>
                    <button className="button button-secondary" type="button" onClick={() => editItem(item)}>Editar</button>
                    <button className="button button-secondary" type="button" onClick={() => toggleActive(item)}>{item.ativo ? 'Pausar' : 'Ativar'}</button>
                    <button className="button button-danger" type="button" onClick={() => removeItem(item)}>Excluir</button>
                  </div>}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}

function FinancePage({ setModal, user }) {
  const [summary, setSummary] = useState(null);
  const [remoteLoaded, setRemoteLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState('Todas');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef(null);
  useClickOutside(filterRef, () => setFilterOpen(false));
  useEffect(() => {
    let active = true;
    const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
    setLoading(true);
    setRemoteLoaded(false);
    setError('');
    getFinanceSummary(monthKey).then((data) => {
      if (active) {
        setSummary(data);
        setRemoteLoaded(true);
      }
    })
      .catch((cause) => { if (active) setError(cause.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [month, reloadKey]);
  async function saveTransaction(values) {
    const payload = {
      tipo: values.tipo,
      descricao: values.descricao,
      categoria: values.categoria,
      valor: Number(values.valor),
      ...(values.data ? { data: new Date(values.data).toISOString() } : {}),
    };
    await createFinancialTransaction(payload);
    setReloadKey((current) => current + 1);
  }
  const transactions = remoteLoaded ? (summary?.transactions || []) : [];
  function parsedDate(value) {
    if (!value) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
      const [year, monthNumber, day] = String(value).split('-').map(Number);
      return new Date(year, monthNumber - 1, day);
    }
    const isoDate = new Date(value);
    if (!Number.isNaN(isoDate.valueOf())) return isoDate;
    const match = String(value).match(/(\d{1,2})\s+([a-zç]{3})\.?,?\s+(\d{4})/i);
    if (!match) return null;
    const months = { jan: 0, fev: 1, mar: 2, abr: 3, mai: 4, jun: 5, jul: 6, ago: 7, set: 8, out: 9, nov: 10, dez: 11 };
    const monthIndex = months[match[2].toLowerCase()];
    return monthIndex === undefined ? null : new Date(Number(match[3]), monthIndex, Number(match[1]));
  }
  function amountValue(transaction) {
    if (typeof transaction.amount === 'number') return transaction.amount;
    const raw = String(transaction.amount || '').replace(/[−–]/g, '-').replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.');
    return Number.parseFloat(raw) || 0;
  }
  const monthTransactions = transactions.filter((transaction) => {
    const date = parsedDate(transaction.date || transaction.createdAt);
    return !date || (date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear());
  });
  const filteredTransactions = monthTransactions.filter((transaction) => {
    const matchesCategory = category === 'Todas' || (transaction.category || '').toLowerCase() === category.toLowerCase();
    const date = parsedDate(transaction.date || transaction.createdAt);
    const dateKey = date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` : '';
    return matchesCategory && (!fromDate || (dateKey && dateKey >= fromDate)) && (!toDate || (dateKey && dateKey <= toDate));
  });
  const calculatedIncome = monthTransactions.reduce((sum, item) => sum + (item.type === 'out' ? 0 : Math.max(0, amountValue(item))), 0);
  const calculatedExpenses = monthTransactions.reduce((sum, item) => sum + (item.type === 'out' ? Math.abs(amountValue(item)) : Math.max(0, -amountValue(item))), 0);
  const calculatedSocialActions = monthTransactions.reduce((sum, item) => sum + (/ação social/i.test(item.category || '') ? Math.abs(amountValue(item)) : 0), 0);
  const income = remoteLoaded && Number.isFinite(summary?.income) ? summary.income : calculatedIncome;
  const expenses = remoteLoaded && Number.isFinite(summary?.expenses) ? summary.expenses : calculatedExpenses;
  const socialActions = remoteLoaded && Number.isFinite(summary?.socialActions) ? summary.socialActions : calculatedSocialActions;
  const money = (value) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const monthTitle = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(month);
  function exportReport() {
    const rows = [['Descrição', 'Categoria', 'Data', 'Tipo', 'Valor'], ...filteredTransactions.map((transaction) => [
      transaction.title || transaction.description || 'Movimentação',
      transaction.category || 'Geral',
      transaction.date || transaction.createdAt || '',
      transaction.type === 'out' ? 'Saída' : 'Entrada',
      amountValue(transaction).toFixed(2).replace('.', ','),
    ])];
    const csv = `\uFEFF${rows.map((row) => row.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(';')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-financeiro-${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
  return <><ConnectionNotice error={error} onDismiss={() => setError('')} /><SectionHeading eyebrow="GESTÃO COM TRANSPARÊNCIA" title="Financeiro" description="Acompanhe as movimentações e cuide dos recursos da comunidade." action={<div className="finance-heading-actions"><button className="button button-secondary" type="button" onClick={exportReport}><Icon name="file" size={16} /> Exportar relatório</button>{user?.role === 'ADMIN' && <button className="button button-primary" type="button" onClick={() => setModal({ type: 'transaction', title: 'Nova movimentação', onSave: saveTransaction })}><Icon name="plus" size={16} /> Nova movimentação</button>}</div>} /><div className="metrics-grid finance-metrics"><article className="metric-card"><div className="metric-top"><span className="metric-icon metric-green"><Icon name="arrowUp" size={18} /></span><span className="metric-trend">{monthTitle.toLocaleUpperCase('pt-BR')}</span></div><span className="metric-label">Entradas</span><strong className="metric-value">{money(income)}</strong><span className="metric-change">Contribuições e ofertas</span></article><article className="metric-card"><div className="metric-top"><span className="metric-icon metric-orange"><Icon name="arrowRight" size={18} /></span><span className="metric-trend">{monthTitle.toLocaleUpperCase('pt-BR')}</span></div><span className="metric-label">Saídas</span><strong className="metric-value">{money(expenses)}</strong><span className="metric-change">Despesas e ações sociais</span></article><article className="metric-card"><div className="metric-top"><span className="metric-icon metric-blue"><Icon name="wallet" size={18} /></span></div><span className="metric-label">Saldo do mês</span><strong className="metric-value">{money(income - expenses)}</strong><span className="metric-change">Atualizado pelas movimentações</span></article><article className="metric-card"><div className="metric-top"><span className="metric-icon metric-lilac"><Icon name="heart" size={18} /></span></div><span className="metric-label">Ações sociais</span><strong className="metric-value">{money(socialActions)}</strong><span className="metric-change">Investidos na comunidade</span></article></div><section className="panel finance-panel"><div className="finance-month-controls"><button className="icon-button" type="button" aria-label="Mês anterior" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}><Icon name="chevronLeft" size={17} /></button><strong>{monthTitle}</strong><button className="icon-button" type="button" aria-label="Próximo mês" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}><Icon name="chevronRight" size={17} /></button></div><div className="panel-heading"><div><span className="eyebrow">{monthTitle.toLocaleUpperCase('pt-BR')}</span><h2>Movimentações recentes</h2></div><div className="popover-anchor" ref={filterRef}><button className="button button-secondary" type="button" aria-expanded={filterOpen} onClick={() => setFilterOpen((open) => !open)}><Icon name="filter" size={15} /> Filtrar</button>{filterOpen && <div className="popover finance-filter-popover"><label className="form-label" htmlFor="finance-category">Categoria</label><select id="finance-category" className="modal-input" value={category} onChange={(event) => setCategory(event.target.value)}><option>Todas</option><option>Contribuições</option><option>Manutenção</option><option>Ação Social</option></select><label className="form-label" htmlFor="finance-from">De</label><input id="finance-from" className="modal-input" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /><label className="form-label" htmlFor="finance-to">Até</label><input id="finance-to" className="modal-input" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /><button className="button button-secondary" type="button" onClick={() => { setCategory('Todas'); setFromDate(''); setToDate(''); }}>Limpar filtros</button></div>}</div></div>{loading && <LoadingState />}{filteredTransactions.length ? <div className="transaction-list">{filteredTransactions.map((transaction, index) => { const type = transaction.type || (amountValue(transaction) < 0 ? 'out' : 'in'); return <article className="transaction-row" key={transaction.id || index}><span className={`transaction-icon transaction-${type}`}><Icon name={type === 'out' ? 'arrowRight' : 'arrowUp'} size={17} /></span><div><strong>{transaction.title || transaction.description || 'Movimentação'}</strong><span>{transaction.category || 'Geral'} <i /> {parsedDate(transaction.date || transaction.createdAt)?.toLocaleDateString('pt-BR') || transaction.date || 'Hoje'}</span></div><strong className={`transaction-amount ${type === 'out' ? 'amount-out' : ''}`}>{typeof transaction.amount === 'number' ? money(Math.abs(transaction.amount)) : transaction.amount || 'R$ 0,00'}</strong></article>; })}</div> : <EmptyState title="Nenhuma movimentação registrada" description="Tente outro mês ou altere os filtros." />}</section></>;
}

function AdminUsersPage({ user, onCurrentUserUpdate }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    getAdminUsers()
      .then((result) => {
        if (active) setUsers(normaliseList(result));
      })
      .catch((cause) => {
        if (active) setError(cause.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const adminCount = users.filter((account) => account.role === 'ADMIN').length;

  async function changeRole(account, role) {
    setSavingId(account.id);
    setError('');
    setMessage('');
    try {
      const updated = await updateUserRole(account.id, role);
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item));
      if (updated.id === user.id) onCurrentUserUpdate(updated);
      setMessage(`Perfil de ${updated.nome || updated.email} atualizado.`);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <>
      <SectionHeading
        eyebrow="ADMINISTRAÇÃO"
        title="Usuários & Permissões"
        description="Gerencie quem tem acesso de administrador. Somente contas verificadas podem receber esse perfil."
      />
      {error && <p className="admin-users-message admin-users-error" role="alert">{error}</p>}
      {message && <p className="admin-users-message admin-users-success" role="status">{message}</p>}
      <section className="panel admin-users-panel">
        <div className="panel-heading admin-users-heading">
          <div><span className="eyebrow">CONTAS CADASTRADAS</span><h2>Usuários e líderes</h2></div>
          <span className="admin-count">{adminCount} administrador{adminCount === 1 ? '' : 'es'}</span>
        </div>
        {loading && <LoadingState label="Carregando usuários..." />}
        {!loading && users.length === 0 && <EmptyState title="Nenhum usuário cadastrado" />}
        {!loading && users.length > 0 && (
          <div className="table-scroll">
            <table className="admin-users-table">
              <thead>
                <tr><th>Nome e e-mail</th><th>Verificação</th><th>Perfil</th><th>Ação</th></tr>
              </thead>
              <tbody>
                {users.map((account) => {
                  const isAdmin = account.role === 'ADMIN';
                  const isLastAdmin = isAdmin && adminCount <= 1;
                  const waitingForVerification = !isAdmin && !account.emailVerificado;
                  const disabled = savingId !== null || isLastAdmin || waitingForVerification;
                  const label = savingId === account.id
                    ? 'Salvando...'
                    : isLastAdmin
                      ? 'Último administrador'
                      : waitingForVerification
                        ? 'Aguardando verificação'
                        : isAdmin
                          ? 'Remover Admin'
                          : 'Tornar Admin';
                  return (
                    <tr key={account.id}>
                      <td><div className="admin-user-identity"><strong>{account.nome || 'Sem nome'}</strong><span>{account.email}</span></div></td>
                      <td><StatusBadge tone={account.emailVerificado ? 'green' : 'gray'}>{account.emailVerificado ? 'Verificado' : 'Pendente'}</StatusBadge></td>
                      <td><span className={`role-badge ${isAdmin ? 'role-admin' : 'role-member'}`}><span />{isAdmin ? 'ADMIN' : 'Membro'}</span></td>
                      <td>
                        <button
                          className={`button ${isAdmin ? 'button-secondary' : 'button-primary'} admin-role-action`}
                          type="button"
                          disabled={disabled}
                          title={isLastAdmin ? 'O sistema precisa manter ao menos um administrador.' : undefined}
                          onClick={() => changeRole(account, isAdmin ? 'Membro' : 'ADMIN')}
                        >{label}</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function CreateModal({ modal, onClose }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [eventEnrollment, setEventEnrollment] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [registrationsLoading, setRegistrationsLoading] = useState(false);
  useEffect(() => {
    setEventEnrollment(modal?.type === 'eventDetails' ? modal.initialEnrollment || null : null);
    setError('');
    setMessage('');
  }, [modal]);
  useEffect(() => {
    if (modal?.type !== 'registrations') return undefined;
    let active = true;
    const fetchRegistrations = modal.resource === 'event'
      ? getEventEnrollments(modal.item.id)
      : modal.resource === 'job'
        ? getJobApplications(modal.item.id)
        : getCourseEnrollments(modal.item.id);
    setRegistrationsLoading(true);
    setRegistrations([]);
    setError('');
    fetchRegistrations
      .then((result) => { if (active) setRegistrations(normaliseList(result)); })
      .catch((cause) => { if (active) setError(cause.message); })
      .finally(() => { if (active) setRegistrationsLoading(false); });
    return () => { active = false; };
  }, [modal?.type, modal?.resource, modal?.item?.id]);
  if (!modal) return null;
  const isReadOnly = ['registrations', 'eventDetails', 'activityList', 'caseHistory', 'caseDetails', 'moderation', 'profile'].includes(modal.type);
  async function updateRegistration(record, status) {
    setSaving(true);
    setError('');
    try {
      const update = modal.resource === 'event'
        ? updateEventEnrollment(modal.item.id, record.id, status)
        : modal.resource === 'job'
          ? updateJobApplication(modal.item.id, record.id, status)
          : updateCourseEnrollment(modal.item.id, record.id, status);
      const updated = await update;
      setRegistrations((current) => current.map((item) => item.id === record.id ? { ...item, ...updated } : item));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }
  async function submitEventEnrollment() {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const enrollment = await modal.onEnroll();
      if (enrollment?.id) setEventEnrollment(enrollment);
      setMessage('Sua inscrição foi enviada para análise.');
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }
  async function cancelEventRegistration() {
    if (!eventEnrollment?.id || !modal.onCancelEnrollment) return;
    setSaving(true);
    setError('');
    try {
      await modal.onCancelEnrollment(eventEnrollment.id);
      setEventEnrollment((current) => ({ ...current, status: 'Cancelada' }));
      setMessage('Sua inscrição foi cancelada.');
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    if (modal.type === 'transaction') {
      const normalizedAmount = String(values.valor).replace(',', '.');
      const amount = Number(normalizedAmount);
      if (!Number.isFinite(amount) || amount <= 0) {
        setError('Informe um valor maior que zero.');
        return;
      }
      if (!/^\d+(?:[.,]\d{1,2})?$/.test(String(values.valor).trim())) {
        setError('Informe o valor com até duas casas decimais.');
        return;
      }
      if (!String(values.descricao).trim()) {
        setError('Informe uma descrição.');
        return;
      }
      values.valor = amount;
    }
    setSaving(true);
    setError('');
    try {
      if (modal.onSave) await modal.onSave(values);
      else if (modal.type === 'member') await createMember(values);
      else if (modal.type === 'changePassword') {
        if (values.newPassword !== values.confirmPassword) throw new Error('As senhas não conferem.');
        const result = await changePassword(values.currentPassword, values.newPassword);
        if (result.token) window.localStorage.setItem(AUTH_TOKEN_KEY, result.token);
      }
      else if (modal.type === 'settings') {
        localStorage.setItem(`ieq-settings-${modal.user?.email || 'default'}`, JSON.stringify({
          emailNotifications: values.emailNotifications === 'true',
        }));
      }
      onClose();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <div><span className="eyebrow">IEQ CACHOEIRA</span><h2 id="modal-title">{modal.title}</h2></div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar"><Icon name="close" size={18} /></button>
        </div>
        {isReadOnly ? <div className="modal-readonly">
          {modal.type === 'eventDetails' ? <>
            <strong>{modal.item?.title || 'Evento da comunidade'}</strong>
            <p>{modal.item?.date ? new Date(modal.item.date).toLocaleString('pt-BR') : 'Data a confirmar'} · {modal.item?.location || 'Local a confirmar'}</p>
            {message && <p role="status">{message}</p>}
            {modal.onEnroll && !eventEnrollment && <button className="button button-primary" type="button" disabled={saving} onClick={submitEventEnrollment}>{saving ? 'Enviando...' : 'Inscrever-se'}</button>}
            {eventEnrollment?.status !== 'Cancelada' && eventEnrollment && <button className="button button-secondary" type="button" disabled={saving} onClick={cancelEventRegistration}>{saving ? 'Cancelando...' : 'Cancelar inscrição'}</button>}
          </> :
            modal.type === 'moderation' ? <><strong>{modal.item?.title || modal.item?.name || 'Oportunidade'}</strong><p>Status atual: {modal.item?.status || 'Pendente'}</p><p>O fluxo de aprovação precisa ser concluído pela liderança na API de empregabilidade.</p></> :
            modal.type === 'caseDetails' ? <><strong>{modal.item?.name || modal.item?.fullName || 'Assistido'}</strong><p>Status: {modal.item?.status || 'Pendente'}</p><p>{modal.item?.demand || modal.item?.description || 'Sem detalhes adicionais.'}</p><p>Este caso contém dados sensíveis. Compartilhe apenas com a equipe autorizada.</p></> :
              modal.type === 'caseHistory' ? (modal.cases || []).length ? <ul>{modal.cases.map((item, index) => <li key={item.id || index}>{item.name || item.fullName} — {item.status || 'Pendente'} ({item.time || item.createdAt || 'sem data'})</li>)}</ul> : <EmptyState title="Nenhum atendimento registrado" /> :
                modal.type === 'activityList' ? (modal.activities || []).length ? <ul>{modal.activities.map((item, index) => <li key={item.id || index}>{item.title || item.description} — {item.time || item.createdAt || ''}</li>)}</ul> : <EmptyState title="Nenhuma atividade registrada" /> :
                  modal.type === 'profile' ? <><strong>{modal.user?.nome || 'Conta'}</strong><p>{modal.user?.email}</p><p>Perfil: {modal.user?.role || 'Membro'}</p></> :
                  modal.type === 'registrations' ? <>
                    <p><strong>{modal.item?.title || 'Oportunidade'}</strong></p>
                    {registrationsLoading && <LoadingState label="Carregando inscrições..." />}
                    {registrations.length ? <ul className="registration-list">{registrations.map((record) => {
                      const status = record.status || 'Pendente';
                      const person = record.user || {};
                      return <li key={record.id}><div><strong>{person.nome || person.name || person.email || 'Inscrito'}</strong><span>{person.email || 'E-mail não informado'}</span><StatusBadge tone={statusTone(status)}>{status}</StatusBadge></div>{status === 'Pendente' && <div className="registration-actions"><button className="button button-primary" type="button" disabled={saving} onClick={() => updateRegistration(record, 'Confirmada')}>Aprovar</button><button className="button button-secondary" type="button" disabled={saving} onClick={() => updateRegistration(record, 'Rejeitada')}>Rejeitar</button></div>}</li>;
                    })}</ul> : !registrationsLoading && <EmptyState title="Nenhuma inscrição recebida" description="As inscrições enviadas aparecerão aqui." />}
                  </> : null}
          {error && <p className="inline-message inline-error" role="alert">{error}</p>}
          <div className="modal-actions"><button className="button button-primary" type="button" onClick={onClose}>Fechar</button></div>
        </div> : <form onSubmit={submit}>
          {modal.type === 'member' && <>
            <label className="form-label" htmlFor="create-name">Nome completo<span className="required-mark"> *</span></label><input id="create-name" name="name" className="modal-input" required defaultValue={modal.initialValues?.name || modal.initialValues?.fullName || ''} placeholder="Nome da pessoa" autoFocus />
            <label className="form-label" htmlFor="create-birthDate">Data de nascimento</label><input id="create-birthDate" name="birthDate" type="date" className="modal-input" defaultValue={modal.initialValues?.birthDate?.slice?.(0, 10) || ''} />
            <label className="form-label" htmlFor="create-address">Endereço</label><input id="create-address" name="address" className="modal-input" defaultValue={modal.initialValues?.address || ''} placeholder="Rua, número, bairro" />
            <label className="form-label" htmlFor="create-phone">Telefone</label><input id="create-phone" name="phone" className="modal-input" defaultValue={modal.initialValues?.phone || ''} placeholder="(41) 99999-9999" />
            <label className="form-label" htmlFor="create-email">E-mail<span className="required-mark"> *</span></label><input id="create-email" name="email" type="email" className="modal-input" required defaultValue={modal.initialValues?.email || ''} placeholder="nome@email.com" />
            <label className="form-label" htmlFor="create-status">Status</label><select id="create-status" name="status" className="modal-input" defaultValue={modal.initialValues?.status || 'Ativo'}><option>Ativo</option><option>Inativo</option></select>
            <label className="form-label" htmlFor="create-role">Perfil de acesso</label><select id="create-role" name="role" className="modal-input" defaultValue={modal.initialValues?.role || modal.initialValues?.access || 'Membro'}><option>Membro</option><option>Voluntário</option><option>Administrador</option></select>
            <label className="consent-field"><input type="checkbox" name="lgpdAccepted" value="true" required defaultChecked={Boolean(modal.initialValues?.lgpdAccepted)} /> Li e aceito o tratamento dos meus dados conforme a LGPD.</label>
          </>}
          {['course', 'job', 'event'].includes(modal.type) && <>
            <label className="form-label" htmlFor="create-name">{modal.type === 'event' ? 'Título do evento' : 'Título'}<span className="required-mark"> *</span></label><input id="create-name" name="title" className="modal-input" required defaultValue={modal.initialValues?.title || ''} placeholder="Título" autoFocus />
            <label className="form-label" htmlFor="create-description">Descrição<span className="required-mark">{['course', 'job'].includes(modal.type) ? ' *' : ''}</span></label><textarea id="create-description" name="description" rows="3" className="modal-input modal-textarea" required={['course', 'job'].includes(modal.type)} defaultValue={modal.initialValues?.description || ''} placeholder="Conte um pouco mais..." />
          </>}
          {modal.type === 'event' && <>
            <label className="form-label" htmlFor="create-date">Data e horário<span className="required-mark"> *</span></label><input id="create-date" name="date" type="datetime-local" className="modal-input" required />
            <label className="form-label" htmlFor="create-location">Local<span className="required-mark"> *</span></label><input id="create-location" name="location" className="modal-input" required placeholder="Templo Principal" />
          </>}
          {modal.type === 'transaction' && <>
            <label className="form-label" htmlFor="transaction-type">Tipo</label><select id="transaction-type" name="tipo" className="modal-input" required defaultValue="entrada"><option value="entrada">Entrada</option><option value="saida">Saída</option></select>
            <label className="form-label" htmlFor="transaction-description">Descrição<span className="required-mark"> *</span></label><input id="transaction-description" name="descricao" className="modal-input" required autoFocus placeholder="Ex.: Oferta de domingo" />
            <label className="form-label" htmlFor="transaction-category">Categoria<span className="required-mark"> *</span></label><select id="transaction-category" name="categoria" className="modal-input" required defaultValue="Contribuições"><option>Contribuições</option><option>Manutenção</option><option>Ação Social</option><option>Outros</option></select>
            <label className="form-label" htmlFor="transaction-amount">Valor (R$)<span className="required-mark"> *</span></label><input id="transaction-amount" name="valor" type="number" min="0.01" step="0.01" className="modal-input" required />
            <label className="form-label" htmlFor="transaction-date">Data e horário</label><input id="transaction-date" name="data" type="datetime-local" className="modal-input" />
          </>}
          {modal.type === 'course' && <><label className="form-label" htmlFor="create-category">Categoria</label><input id="create-category" name="category" className="modal-input" defaultValue={modal.initialValues?.category || ''} placeholder="Ex.: Tecnologia" /><label className="form-label" htmlFor="course-start">Data de início</label><input id="course-start" name="startDate" type="date" className="modal-input" defaultValue={modal.initialValues?.startDate?.slice?.(0, 10) || ''} /><label className="form-label" htmlFor="course-end">Data de término</label><input id="course-end" name="endDate" type="date" className="modal-input" defaultValue={modal.initialValues?.endDate?.slice?.(0, 10) || ''} /><p className="form-hint">O curso será enviado como pendente de moderação pela liderança.</p></>}
          {modal.type === 'job' && <>
            <label className="form-label" htmlFor="create-company">Empresa</label><input id="create-company" name="company" className="modal-input" defaultValue={modal.initialValues?.company || ''} placeholder="Nome da empresa" />
            <label className="form-label" htmlFor="job-requirements">Requisitos<span className="required-mark"> *</span></label><textarea id="job-requirements" name="requirements" rows="3" className="modal-input modal-textarea" required defaultValue={modal.initialValues?.requirements || ''} placeholder="Experiência e qualificações desejadas" />
            <p className="form-hint">A vaga ficará pendente de moderação pela liderança.</p>
          </>}
          {modal.type === 'scale' && <>
            <label className="form-label" htmlFor="create-ministry">Ministério / equipe<span className="required-mark"> *</span></label><input id="create-ministry" name="ministry" className="modal-input" required placeholder="Ex.: Recepção" />
            <label className="form-label" htmlFor="create-date">Data e horário<span className="required-mark"> *</span></label><input id="create-date" name="date" type="datetime-local" className="modal-input" required />
            <label className="form-label" htmlFor="create-volunteer">Voluntário ativo<span className="required-mark"> *</span></label><select id="create-volunteer" name="volunteer" className="modal-input" required defaultValue=""><option value="" disabled>Selecione um voluntário</option>{modal.members?.map((member) => <option key={member.id} value={member.id}>{member.name || member.fullName}</option>)}</select>
            {!modal.members?.length && <p className="form-hint">Nenhum membro ativo foi carregado. Reconecte à API para verificar a disponibilidade.</p>}
          </>}
          {modal.type === 'socialCase' && <>
            <label className="form-label" htmlFor="create-member">Membro cadastrado<span className="required-mark"> *</span></label><select id="create-member" name="memberId" className="modal-input" required defaultValue=""><option value="" disabled>Selecione um membro</option>{modal.members?.map((member) => <option key={member.id} value={member.id}>{member.name || member.fullName}</option>)}</select>
            <label className="form-label" htmlFor="create-demand">Demanda relatada<span className="required-mark"> *</span></label><textarea id="create-demand" name="demand" rows="4" className="modal-input modal-textarea" required />
            <label className="consent-field"><input type="checkbox" name="confidential" value="true" required /> Confirmo que este registro contém dado sensível e será tratado com sigilo.</label>
          </>}
          {modal.type === 'settings' && <>
            <label className="consent-field"><input type="checkbox" name="emailNotifications" value="true" defaultChecked /> Receber avisos de atividades</label>
            <p className="form-hint">Desmarque para ocultar e pausar os selos de notificações.</p>
          </>}
          {modal.type === 'changePassword' && <>
            <label className="form-label" htmlFor="current-password">Senha atual</label>
            <input id="current-password" name="currentPassword" type="password" className="modal-input" required autoComplete="current-password" />
            <label className="form-label" htmlFor="new-password">Nova senha</label>
            <input id="new-password" name="newPassword" type="password" className="modal-input" required minLength={8} autoComplete="new-password" />
            <label className="form-label" htmlFor="confirm-new-password">Confirme a nova senha</label>
            <input id="confirm-new-password" name="confirmPassword" type="password" className="modal-input" required minLength={8} autoComplete="new-password" />
          </>}
          {error && <p className="modal-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button className="button button-secondary" type="button" onClick={onClose}>Cancelar</button>
            <button className="button button-primary" disabled={saving} type="submit">{saving ? <><span className="spinner spinner-light" /> Salvando...</> : <><Icon name="check" size={16} /> Salvar</>}</button>
          </div>
        </form>}
      </section>
    </div>
  );
}

function LoginPage({ onAuthenticated, notice = '', emailVerification }) {
  const initialResetToken = new URL(window.location.href).searchParams.get('resetToken');
  const [mode, setMode] = useState(initialResetToken ? 'reset' : 'login');
  const [resetToken] = useState(initialResetToken);
  useEffect(() => {
    if (initialResetToken) window.history.replaceState({}, '', '/login');
  }, [initialResetToken]);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [pendingMessage, setPendingMessage] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');
  const isRegistering = mode === 'register';

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setUnverifiedEmail('');
    if (mode === 'forgot') {
      setLoading(true);
      try {
        const result = await forgotPassword(email.trim());
        setSuccess(result.message);
      } catch (cause) {
        setError(cause.message);
      } finally {
        setLoading(false);
      }
      return;
    }
    if (mode === 'reset') {
      if (!resetToken) {
        setError('Link de redefinição inválido.');
        return;
      }
      if (password !== confirmation) {
        setError('As senhas não conferem.');
        return;
      }
      setLoading(true);
      try {
        const result = await resetPassword(resetToken, password);
        setSuccess(result.message);
        setMode('login');
        window.history.replaceState({}, '', '/login');
      } catch (cause) {
        setError(cause.message);
      } finally {
        setPassword('');
        setConfirmation('');
        setLoading(false);
      }
      return;
    }
    if (password.length < 8) {
      setError('A senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (isRegistering && password !== confirmation) {
      setError('As senhas não conferem.');
      return;
    }

    setLoading(true);
    try {
      if (isRegistering) {
        const result = await register({ nome: nome.trim() || undefined, email: email.trim(), password });
        setPassword('');
        setConfirmation('');
        setPendingEmail(result.email || email.trim());
        setPendingMessage(result.message || 'Cadastro realizado! Enviamos um link de confirmação para o seu e-mail.');
        setMode('pending');
      } else {
        const session = await login({ identifier: email.trim(), password });
        window.localStorage.setItem(AUTH_TOKEN_KEY, session.token);
        if (session.refreshToken) window.localStorage.setItem(AUTH_REFRESH_TOKEN_KEY, session.refreshToken);
        onAuthenticated(session.user);
      }
    } catch (cause) {
      setError(cause.message);
      if (cause.code === 'EMAIL_NOT_VERIFIED') setUnverifiedEmail(cause.email || email.trim());
    } finally {
      setPassword('');
      setConfirmation('');
      setLoading(false);
    }
  }

  async function resendConfirmation(targetEmail) {
    const normalizedEmail = targetEmail.trim();
    setResendMessage('');
    setResendError('');
    if (!normalizedEmail) {
      setResendError('Informe seu e-mail para solicitar uma nova confirmação.');
      return;
    }

    setResending(true);
    try {
      const result = await resendVerification(normalizedEmail);
      setResendMessage(result.message);
    } catch (cause) {
      setResendError(cause.message);
    } finally {
      setResending(false);
    }
  }

  if (mode === 'pending') {
    return (
      <section className="panel login-panel">
        <span className="brand-symbol"><span>IEQ</span><i /></span>
        <h1>Verifique seu e-mail</h1>
        <p>{pendingMessage} <strong>{pendingEmail}</strong>. Confirme seu endereço antes de entrar.</p>
        {resendMessage && <p className="auth-success" role="status">{resendMessage}</p>}
        {resendError && <p className="auth-error" role="alert">{resendError}</p>}
        <button className="button button-primary auth-submit" type="button" disabled={resending} onClick={() => resendConfirmation(pendingEmail)}>
          {resending ? 'Enviando...' : 'Reenviar e-mail de confirmação'}
        </button>
        <button className="auth-switch" type="button" onClick={() => { setMode('login'); setResendMessage(''); setResendError(''); }}>
          Voltar para o Login
        </button>
      </section>
    );
  }

  if (mode === 'forgot' || mode === 'reset') {
    const resetting = mode === 'reset';
    return (
      <section className="panel login-panel">
        <span className="brand-symbol"><span>IEQ</span><i /></span>
        <h1>{resetting ? 'Redefinir senha' : 'Esqueci minha senha'}</h1>
        <p>{resetting ? 'Informe sua nova senha.' : 'Informe seu e-mail para receber as instruções.'}</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {success && <p className="auth-success" role="status">{success}</p>}
        <form className="auth-form" onSubmit={submit}>
          {!resetting && <>
            <label className="form-label" htmlFor="forgot-email">E-mail</label>
            <input id="forgot-email" className="modal-input" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </>}
          {resetting && <>
            <label className="form-label" htmlFor="reset-password">Nova senha</label>
            <input id="reset-password" className="modal-input" type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} />
            <label className="form-label" htmlFor="reset-confirmation">Confirme a nova senha</label>
            <input id="reset-confirmation" className="modal-input" type="password" required minLength={8} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          </>}
          <button className="button button-primary auth-submit" type="submit" disabled={loading}>
            {loading ? 'Aguarde...' : resetting ? 'Redefinir senha' : 'Enviar instruções'}
          </button>
        </form>
        <button className="auth-switch" type="button" onClick={() => { setMode('login'); setError(''); setSuccess(''); }}>Voltar para o Login</button>
      </section>
    );
  }

  return (
    <section className="panel login-panel">
      <span className="brand-symbol"><span>IEQ</span><i /></span>
      <h1>{isRegistering ? 'Criar conta' : 'Entrar'}</h1>
      <p>{isRegistering ? 'Cadastre-se para acessar a comunidade IEQ Cachoeira.' : 'Acesse sua conta para continuar.'}</p>
      {notice && <p className="auth-notice" role="status">{notice}</p>}
      {success && <p className="auth-success" role="status">{success}</p>}
      {emailVerification?.status === 'loading' && <p className="auth-notice" role="status">Confirmando seu e-mail...</p>}
      {emailVerification?.status === 'success' && <p className="auth-success" role="status">{emailVerification.message}</p>}
      {emailVerification?.status === 'error' && <p className="auth-error" role="alert">{emailVerification.message}</p>}
      <form className="auth-form" onSubmit={submit}>
        {isRegistering && <>
          <label className="form-label" htmlFor="auth-name">Nome (opcional)</label>
          <input id="auth-name" className="modal-input" type="text" autoComplete="name" value={nome} onChange={(event) => setNome(event.target.value)} />
        </>}
        <label className="form-label" htmlFor="auth-email">E-mail / Usuário</label>
        <input id="auth-email" className="modal-input" type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
        <label className="form-label" htmlFor="auth-password">Senha</label>
        <input id="auth-password" className="modal-input" type="password" required minLength={8} autoComplete={isRegistering ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} />
        {isRegistering && <>
          <span className="form-hint">A senha deve conter no mínimo 8 caracteres.</span>
          <label className="form-label" htmlFor="auth-confirmation">Confirme a senha</label>
          <input id="auth-confirmation" className="modal-input" type="password" required minLength={8} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
        </>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {unverifiedEmail && <button className="auth-resend" type="button" disabled={resending} onClick={() => resendConfirmation(unverifiedEmail)}>{resending ? 'Enviando...' : 'Reenviar e-mail de confirmação'}</button>}
        {emailVerification?.status === 'error' && <button className="auth-resend" type="button" disabled={resending} onClick={() => resendConfirmation(email)}>{resending ? 'Enviando...' : 'Solicitar novo link de confirmação'}</button>}
        {resendMessage && <p className="auth-success" role="status">{resendMessage}</p>}
        {resendError && <p className="auth-error" role="alert">{resendError}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={loading}>
          {loading ? <><span className="spinner spinner-light" /> Aguarde...</> : isRegistering ? 'Cadastrar-se' : 'Entrar'}
        </button>
      </form>
      <button className="auth-switch" type="button" onClick={() => { setMode(isRegistering ? 'login' : 'register'); setError(''); setSuccess(''); }}>
        {isRegistering ? 'Já tenho conta — Entrar' : 'Cadastrar-se'}
      </button>
      {!isRegistering && <button className="auth-switch" type="button" onClick={() => { setMode('forgot'); setError(''); setSuccess(''); }}>Esqueci minha senha</button>}
    </section>
  );
}

function App() {
  const [path, setPath] = useState(getPath);
  const [modal, setModal] = useState(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState('');
  const verificationRequest = useRef(null);
  const [verificationToken] = useState(() => {
    const url = new URL(window.location.href);
    return url.searchParams.get('verifyToken')
      || (url.pathname === '/confirmar-email' ? url.searchParams.get('token') : null);
  });
  const [emailVerification, setEmailVerification] = useState(() => ({
    status: verificationToken ? 'loading' : 'idle',
    message: '',
  }));

  useEffect(() => {
    let active = true;
    if (!window.localStorage.getItem(AUTH_TOKEN_KEY)) {
      setAuthLoading(false);
      if (getPath() !== '/login') {
        window.history.replaceState({}, '', '/login');
        setPath('/login');
        setAuthNotice('Entre para acessar o sistema.');
      }
      return () => { active = false; };
    }

    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setAuthNotice('Sua sessão expirou. Entre novamente.');
          if (getPath() !== '/login') {
            window.history.replaceState({}, '', '/login');
            setPath('/login');
          }
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!verificationToken) return undefined;
    let active = true;
    if (!verificationRequest.current) {
      const url = new URL(window.location.href);
      url.searchParams.delete('verifyToken');
      if (url.pathname === '/confirmar-email') {
        url.searchParams.delete('token');
      }
      url.pathname = '/login';
      setPath('/login');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
      verificationRequest.current = verifyEmail(verificationToken);
    }

    verificationRequest.current
      .then((result) => {
        if (active) setEmailVerification({ status: 'success', message: result.message });
      })
      .catch((cause) => {
        if (active) setEmailVerification({
          status: 'error',
          message: cause.message,
          code: cause.code,
        });
      });

    return () => { active = false; };
  }, [verificationToken]);

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
      setAuthNotice('Sua sessão expirou. Entre novamente.');
      setModal(null);
      if (getPath() !== '/login') {
        window.history.pushState({}, '', '/login');
        setPath('/login');
      }
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  useEffect(() => {
    const updatePath = () => setPath(getPath());
    window.addEventListener('popstate', updatePath);
    return () => window.removeEventListener('popstate', updatePath);
  }, []);
  useEffect(() => {
    function handleCommandShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if (!user || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        event.preventDefault();
        setCommandOpen(true);
      }
      if (event.key === 'Escape') setCommandOpen(false);
    }
    document.addEventListener('keydown', handleCommandShortcut);
    return () => document.removeEventListener('keydown', handleCommandShortcut);
  }, [user]);
  useEffect(() => {
    if (!authLoading && user?.role !== 'ADMIN' && adminOnlyPaths.includes(path)) {
      window.history.replaceState({}, '', '/');
      setPath('/');
    }
  }, [authLoading, path, user?.role]);
  function navigate(event, href) {
    if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)) return;
    if (event) event.preventDefault();
    if (getPath() !== href) {
      window.history.pushState({}, '', href);
      setPath(href);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }
  async function logout() {
    const logoutRequest = logoutSession();
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_REFRESH_TOKEN_KEY);
    setUser(null);
    setAuthNotice('Sessão encerrada.');
    setModal(null);
    navigate(null, '/login');
    logoutRequest.catch(() => {});
  }
  function handleAuthenticated(authenticatedUser) {
    setUser(authenticatedUser);
    setAuthNotice('');
    navigate(null, '/');
  }
  function handleCurrentUserUpdate(updatedUser) {
    setUser((current) => current?.id === updatedUser.id ? { ...current, ...updatedUser } : current);
  }
  function openProfile() {
    setModal({ type: 'profile', title: 'Meu perfil', user });
  }
  if (authLoading) return <div className="auth-loading"><LoadingState label="Validando sessão..." /></div>;
  if (!user || path === '/login' || path === '/cadastro') {
    return <main className="auth-shell"><LoginPage onAuthenticated={handleAuthenticated} notice={authNotice} emailVerification={emailVerification} /></main>;
  }
  const isAdminOnlyPath = user?.role !== 'ADMIN' && adminOnlyPaths.includes(path);
  const title = isAdminOnlyPath ? routeTitles['/'] : routeTitles[path] || routeTitles['/'];
  const activePath = isAdminOnlyPath ? '/' : path === '/triagem-social' ? '/triagem' : path;
  let pageContent;
  if (path === '/' || isAdminOnlyPath) pageContent = <DashboardPage setModal={setModal} user={user} />;
  else if (path === '/membros' && user?.role === 'ADMIN') pageContent = <MembersPage setModal={setModal} />;
  else if (path === '/triagem' || path === '/triagem-social') pageContent = <TriagePage setModal={setModal} />;
  else if (path === '/empregabilidade') pageContent = <EmploymentPage setModal={setModal} user={user} />;
  else if (path === '/eventos') pageContent = <EventsPage setModal={setModal} user={user} />;
  else if (path === '/escalas') pageContent = <ScalesPage setModal={setModal} onNavigate={navigate} user={user} />;
  else if (path === '/financeiro' && user?.role === 'ADMIN') pageContent = <FinancePage setModal={setModal} user={user} />;
  else if (path === '/midia') pageContent = <CultoMediaPage user={user} />;
  else if (path === '/usuarios-permissoes' && user?.role === 'ADMIN') {
    pageContent = <AdminUsersPage user={user} onCurrentUserUpdate={handleCurrentUserUpdate} />;
  } else pageContent = <DashboardPage setModal={setModal} user={user} />;

  return (
    <div className="app-shell">
      <Sidebar activePath={routeTitles[activePath] ? activePath : '/'} onNavigate={navigate} onOpenProfile={openProfile} user={user} />
      <main className="main-area">
        <Topbar title={title} onNavigate={navigate} setModal={setModal} onLogout={logout} user={user} />
        <div className="page-content">
          {pageContent}
          <footer className="page-footer"><span>© 2026 IEQ Cachoeira</span><span>Feito com <span className="footer-heart">♥</span> para servir melhor.</span></footer>
        </div>
      </main>
      <CreateModal modal={modal} onClose={() => setModal(null)} />
      {commandOpen && <CommandPalette user={user} onNavigate={navigate} onClose={() => setCommandOpen(false)} />}
    </div>
  );
}

export default App;
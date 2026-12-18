import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Download, Eye, EyeOff, Edit, GripVertical, ArrowUp, ArrowDown, KeyRound, Copy, Check } from 'lucide-react';
import { api, clearSession, getFileUrl, formatIST } from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout/DashboardLayout';
import * as XLSX from 'xlsx';
import './Dashboards.css';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [apps, setApps] = useState([]);
  const [juryMembers, setJuryMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Dropdown & Filter States
  const [userFilter, setUserFilter] = useState('ALL');
  const [appFilter, setAppFilter] = useState('ALL');
  const [appPage, setAppPage] = useState(1);
  const [userPage, setUserPage] = useState(1);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [appDropdownOpen, setAppDropdownOpen] = useState(false);

  // User edit modal states
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userForm, setUserForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    role: 'USER',
    password: ''
  });
  const [userModalError, setUserModalError] = useState('');
  const [userModalSubmitting, setUserModalSubmitting] = useState(false);
  const [showUserPassword, setShowUserPassword] = useState(false);

  // Jury edit modal states
  const [showJuryModal, setShowJuryModal] = useState(false);
  const [selectedJuryMember, setSelectedJuryMember] = useState(null);
  const [juryForm, setJuryForm] = useState({
    name: '',
    email: '',
    role: '',
    type: 'JURY',
    sortOrder: 0,
    password: '',
    instagramUrl: '',
    imageFile: null
  });
  const [juryModalError, setJuryModalError] = useState('');
  const [juryModalSubmitting, setJuryModalSubmitting] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [showJuryPassword, setShowJuryPassword] = useState(false);
  const [initialJuryPassword, setInitialJuryPassword] = useState('');
  const [loadingJuryPassword, setLoadingJuryPassword] = useState(false);
  const [juryHasStoredPassword, setJuryHasStoredPassword] = useState(false);
  const juryPasswordTouchedRef = useRef(false);
  const activeJuryEditIdRef = useRef(null);

  // View Jury Password modal states
  const [showViewPasswordModal, setShowViewPasswordModal] = useState(false);
  const [viewPasswordMember, setViewPasswordMember] = useState(null);
  const [viewPasswordData, setViewPasswordData] = useState({ loading: false, password: '', hasPassword: false, error: '' });
  const [revealModalPassword, setRevealModalPassword] = useState(true);
  const [copiedPassword, setCopiedPassword] = useState(false);

  // Jury delete confirmation states
  const [showJuryDeleteConfirm, setShowJuryDeleteConfirm] = useState(false);
  const [juryToDelete, setJuryToDelete] = useState(null);
  const [juryDeleteSubmitting, setJuryDeleteSubmitting] = useState(false);

  const [draggedIndex, setDraggedIndex] = useState(null);


  // Auto cleanup for preview object URL on unmount/change
  useEffect(() => {
    return () => {
      if (imagePreviewUrl && imagePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);


  // Dropdown Refs
  const userDropdownRef = useRef(null);
  const appDropdownRef = useRef(null);

  const fetchAdminData = useCallback(async () => {
    try {
      const [uRes, aRes, jRes] = await Promise.all([
        api.getAdminUsers(),
        api.getAdminApps(),
        api.getJuryMembers()
      ]);
      setUsers(uRes);
      setApps(aRes);
      setJuryMembers(jRes || []);
    } catch (err) {
      setError('Failed to fetch data or unauthorized.');
    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  useEffect(() => {
    setAppPage(1);
  }, [appFilter]);

  useEffect(() => {
    setUserPage(1);
  }, [userFilter]);

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setUserForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      mobile: user.mobile || '',
      role: user.role || 'USER',
      password: ''
    });
    setUserModalError('');
    setShowUserPassword(false);
    setShowUserModal(true);
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    setUserModalError('');
    setUserModalSubmitting(true);
    try {
      await api.updateAdminUser(selectedUser.id, {
        FirstName: userForm.firstName,
        LastName: userForm.lastName,
        Email: userForm.email,
        Mobile: userForm.mobile || null,
        Role: userForm.role,
        Password: userForm.password || null
      });
      setShowUserModal(false);
      setShowUserPassword(false);
      fetchAdminData();
    } catch (err) {
      setUserModalError(err.message || 'Failed to update user.');
    } finally {
      setUserModalSubmitting(false);
    }
  };

  const handleEditJuryMember = async (member) => {
    activeJuryEditIdRef.current = member.id;
    juryPasswordTouchedRef.current = false;
    setSelectedJuryMember(member);
    setJuryForm({
      name: member.name || '',
      email: member.email || '',
      role: member.role || '',
      type: member.type || 'USER',
      sortOrder: member.sortOrder || 0,
      password: '',
      instagramUrl: member.instagramUrl || '',
      imageFile: null
    });
    if (imagePreviewUrl && imagePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImagePreviewUrl(member.imageUrl ? getFileUrl(member.imageUrl) : '');
    setJuryModalError('');
    setShowJuryPassword(false);
    setInitialJuryPassword('');
    setJuryHasStoredPassword(false);
    setLoadingJuryPassword(true);
    setShowJuryModal(true);

    try {
      const res = await api.getJuryMemberPassword(member.id);
      if (activeJuryEditIdRef.current !== member.id) return;
      if (res?.hasPassword && res?.password) {
        setInitialJuryPassword(res.password);
        setJuryHasStoredPassword(true);
        if (!juryPasswordTouchedRef.current) {
          setJuryForm(prev => ({ ...prev, password: res.password }));
        }
      }
    } catch {
      // Keep password blank if fetch fails
    } finally {
      if (activeJuryEditIdRef.current === member.id) {
        setLoadingJuryPassword(false);
      }
    }
  };

  const handleViewJuryPassword = async (member) => {
    setViewPasswordMember(member);
    setRevealModalPassword(true);
    setCopiedPassword(false);
    setViewPasswordData({ loading: true, password: '', hasPassword: false, error: '' });
    setShowViewPasswordModal(true);

    try {
      const res = await api.getJuryMemberPassword(member.id);
      setViewPasswordData({
        loading: false,
        password: res?.password || '',
        hasPassword: Boolean(res?.hasPassword && res?.password),
        error: ''
      });
    } catch (err) {
      setViewPasswordData({
        loading: false,
        password: '',
        hasPassword: false,
        error: err.message || 'Failed to fetch password.'
      });
    }
  };

  const handleCopyPassword = async () => {
    if (!viewPasswordData.password) return;
    try {
      await navigator.clipboard.writeText(viewPasswordData.password);
      setCopiedPassword(true);
      setTimeout(() => setCopiedPassword(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleAddJuryMember = () => {
    activeJuryEditIdRef.current = null;
    juryPasswordTouchedRef.current = false;
    setSelectedJuryMember(null);
    setJuryForm({
      name: '',
      email: '',
      role: '',
      type: 'JURY',
      sortOrder: juryMembers.length + 1,
      password: '',
      instagramUrl: '',
      imageFile: null
    });
    if (imagePreviewUrl && imagePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImagePreviewUrl('');
    setJuryModalError('');
    setShowJuryPassword(false);
    setInitialJuryPassword('');
    setJuryHasStoredPassword(false);
    setLoadingJuryPassword(false);
    setShowJuryModal(true);
  };

  const handleCloseJuryModal = () => {
    activeJuryEditIdRef.current = null;
    juryPasswordTouchedRef.current = false;
    if (imagePreviewUrl && imagePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImagePreviewUrl('');
    setShowJuryPassword(false);
    setInitialJuryPassword('');
    setJuryHasStoredPassword(false);
    setLoadingJuryPassword(false);
    setShowJuryModal(false);
  };

  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
  };

  const handleDrop = async (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const reorderedList = [...juryMembers];
    const draggedItem = reorderedList[draggedIndex];
    reorderedList.splice(draggedIndex, 1);
    reorderedList.splice(targetIndex, 0, draggedItem);

    const updatedList = reorderedList.map((item, idx) => ({
      ...item,
      sortOrder: idx + 1,
    }));

    setJuryMembers(updatedList);
    setDraggedIndex(null);

    try {
      await api.reorderJuryMembers(updatedList.map(item => ({ id: item.id, sortOrder: item.sortOrder })));
    } catch (err) {
      alert(err.message || 'Failed to update order.');
      fetchAdminData();
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleMoveUp = async (index) => {
    if (index === 0) return;
    const reorderedList = [...juryMembers];
    const item = reorderedList[index];
    reorderedList.splice(index, 1);
    reorderedList.splice(index - 1, 0, item);

    const updatedList = reorderedList.map((item, idx) => ({
      ...item,
      sortOrder: idx + 1,
    }));

    setJuryMembers(updatedList);

    try {
      await api.reorderJuryMembers(updatedList.map(item => ({ id: item.id, sortOrder: item.sortOrder })));
    } catch (err) {
      alert(err.message || 'Failed to update order.');
      fetchAdminData();
    }
  };

  const handleMoveDown = async (index) => {
    if (index === juryMembers.length - 1) return;
    const reorderedList = [...juryMembers];
    const item = reorderedList[index];
    reorderedList.splice(index, 1);
    reorderedList.splice(index + 1, 0, item);

    const updatedList = reorderedList.map((item, idx) => ({
      ...item,
      sortOrder: idx + 1,
    }));

    setJuryMembers(updatedList);

    try {
      await api.reorderJuryMembers(updatedList.map(item => ({ id: item.id, sortOrder: item.sortOrder })));
    } catch (err) {
      alert(err.message || 'Failed to update order.');
      fetchAdminData();
    }
  };

  const handleDeleteJuryMember = (id, name) => {
    setJuryToDelete({ id, name });
    setShowJuryDeleteConfirm(true);
  };

  const confirmDeleteJuryMember = async () => {
    if (!juryToDelete) return;
    setJuryDeleteSubmitting(true);
    try {
      await api.deleteJuryMember(juryToDelete.id);
      setShowJuryDeleteConfirm(false);
      setJuryToDelete(null);
      fetchAdminData();
    } catch (err) {
      alert(err.message || 'Failed to delete jury member.');
    } finally {
      setJuryDeleteSubmitting(false);
    }
  };

  const handleJurySubmit = async (e) => {
    e.preventDefault();
    setJuryModalError('');

    // Validation for profile photo
    if (!selectedJuryMember && !juryForm.imageFile) {
      setJuryModalError('Profile Photo is mandatory.');
      return;
    }
    if (selectedJuryMember && !juryForm.imageFile && !selectedJuryMember.imageUrl) {
      setJuryModalError('Profile Photo is mandatory.');
      return;
    }

    setJuryModalSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', juryForm.name);
      formData.append('email', juryForm.email);
      const passwordToSend = selectedJuryMember
        ? (juryPasswordTouchedRef.current && juryForm.password !== initialJuryPassword ? juryForm.password : '')
        : juryForm.password;
      formData.append('password', passwordToSend);
      formData.append('role', juryForm.role);
      formData.append('type', juryForm.type);
      formData.append('sortOrder', juryForm.sortOrder);
      formData.append('instagramUrl', juryForm.instagramUrl);
      if (juryForm.imageFile) {
        formData.append('image', juryForm.imageFile);
      }

      if (selectedJuryMember) {
        await api.updateJuryMember(selectedJuryMember.id, formData);
      } else {
        await api.createJuryMember(formData);
      }

      // Cleanup preview URL
      if (imagePreviewUrl && imagePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
      setImagePreviewUrl('');
      setShowJuryModal(false);
      fetchAdminData();
    } catch (err) {
      setJuryModalError(err.message || 'Failed to save jury member.');
    } finally {
      setJuryModalSubmitting(false);
    }
  };


  // Click outside listener to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
      if (appDropdownRef.current && !appDropdownRef.current.contains(event.target)) {
        setAppDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    clearSession();
    navigate('/auth');
  };

  // Padded double-digit ID formatting (e.g. 01, 02)
  const formatId = (id) => {
    if (!id) return '';
    const numStr = String(id);
    if (/^\d+$/.test(numStr)) {
      return numStr.padStart(2, '0');
    }
    return numStr;
  };

  const juriesList = juryMembers.filter(m => m.type === 'JURY');
  const totalJuries = juriesList.length;

  // Filter Registered Users
  const filteredUsers = users.filter(u => {
    if (u.role?.toUpperCase() !== 'USER') return false;
    if (userFilter === 'ALL') return true;

    const appStatus = u.applicationStatus ? u.applicationStatus.toUpperCase() : null;
    if (userFilter === 'NEW') return !appStatus;
    if (userFilter === 'DRAFT') return appStatus === 'DRAFT';
    if (userFilter === 'SUBMITTED') return appStatus && appStatus !== 'DRAFT';

    return true;
  });

  const USER_ITEMS_PER_PAGE = 10;
  const paginatedUsers = filteredUsers.slice((userPage - 1) * USER_ITEMS_PER_PAGE, userPage * USER_ITEMS_PER_PAGE);
  const totalUserPages = Math.ceil(filteredUsers.length / USER_ITEMS_PER_PAGE);

  // Filter Applications
  const filteredApps = apps.filter(a => {
    if (appFilter === 'ALL') return true;
    const statusUpper = a.status?.toUpperCase() || '';
    if (appFilter === 'DRAFT') return statusUpper === 'DRAFT';
    if (appFilter === 'SUBMITTED') return statusUpper === 'SUBMITTED';
    if (appFilter === 'UNDER_VALIDATOR_REVIEW') return statusUpper === 'UNDER_VALIDATOR_REVIEW';
    if (appFilter === 'VALIDATOR_APPROVED') return statusUpper === 'VALIDATOR_APPROVED';
    if (appFilter === 'VALIDATOR_REJECTED') return statusUpper === 'VALIDATOR_REJECTED';
    if (appFilter === 'UNDER_JURY_REVIEW') return statusUpper === 'UNDER_JURY_REVIEW';
    if (appFilter === 'JURY_APPROVED') return statusUpper === 'JURY_APPROVED';
    if (appFilter === 'JURY_REJECTED') return statusUpper === 'JURY_REJECTED';
    return true;
  });

  const ITEMS_PER_PAGE = 10;
  const paginatedApps = filteredApps.slice((appPage - 1) * ITEMS_PER_PAGE, appPage * ITEMS_PER_PAGE);
  const totalPages = Math.ceil(filteredApps.length / ITEMS_PER_PAGE);

  const getRankedApplications = () => {
    const subApps = apps.filter(a => a.status && a.status.toUpperCase() === 'JURY_APPROVED');
    const sorted = [...subApps].sort((a, b) => {
      if ((b.average_score || 0) !== (a.average_score || 0)) {
        return (b.average_score || 0) - (a.average_score || 0);
      }
      return (b.validator_score || 0) - (a.validator_score || 0);
    });

    let currentRank = 1;
    return sorted.map((app, idx) => {
      if (idx > 0) {
        const prevApp = sorted[idx - 1];
        const sameScore = (app.average_score || 0) === (prevApp.average_score || 0) &&
                          (app.validator_score || 0) === (prevApp.validator_score || 0);
        if (!sameScore) {
          currentRank = idx + 1;
        }
      }
      return { ...app, rank: currentRank };
    });
  };

  const handleDownloadFinalSheetExcel = () => {
    const rankedApps = getRankedApplications();
    const juriesList = juryMembers.filter(m => m.type === 'JURY');

    const headers = [
      'Rank', 'Applicant Name', 'Email', 'Company', 
      'Validator Score',
      ...juriesList.map(j => `${j.name} Score`),
      'Final Score'
    ];

    const rows = rankedApps.map(row => {
      const juryScores = juriesList.map(j => {
        const rev = (row.jury_reviews || []).find(r => 
          (r.jury_email || r.juryEmail || r.JuryEmail || '').toLowerCase() === (j.email || j.Email || '').toLowerCase()
        );
        return rev ? Number(rev.weightedScore.toFixed(2)) : '—';
      });

      return [
        row.rank,
        row.user_name || '',
        row.user_email || '',
        row.company || '',
        row.validator_score ? Number(row.validator_score.toFixed(2)) : '—',
        ...juryScores,
        row.average_score ? Number(row.average_score.toFixed(2)) : 0.00
      ];
    });

    const sheetData = [headers, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Evaluation Standings');

    // Auto-fit column widths
    const maxLens = headers.map((h, i) => {
      let maxLen = h.length;
      rows.forEach(r => {
        const valStr = String(r[i] || '');
        if (valStr.length > maxLen) maxLen = valStr.length;
      });
      return { wch: maxLen + 3 };
    });
    worksheet['!cols'] = maxLens;

    XLSX.writeFile(workbook, 'final_evaluation_sheet.xlsx');
  };

  // Download filtered data as CSV
  const handleDownloadCSV = (data, type) => {
    let headers = [];
    let filename = '';

    if (type === 'users') {
      filename = `registered_users_${userFilter.toLowerCase()}.csv`;
      headers = [
        { label: 'Submission Time', key: 'submittedAt', format: (_, row) => formatIST(row.submittedAt || row.createdAt) },
        { label: 'First Name', key: 'firstName' },
        { label: 'Last Name', key: 'lastName' },
        { label: 'Email', key: 'email' },
        { label: 'Mobile', key: 'mobile' },
        { label: 'App Status', key: 'applicationStatus', format: (v) => v ? (v === 'DRAFT' ? 'Draft' : 'Submitted') : 'Registered' }
      ];
    } else {
      filename = `submitted_applications_${appFilter.toLowerCase()}.csv`;
      headers = [
        { label: 'App ID', key: 'id', format: (v) => formatId(v) },
        { label: 'Name', key: 'user_name' },
        { label: 'Email', key: 'user_email' },
        { label: 'Company', key: 'company' },
        { label: 'Status', key: 'status' },
        { label: 'Submitted Date', key: 'submitted_at', format: (v) => formatIST(v) },
        { label: 'Validator Score', key: 'validator_score', format: (v) => v ? v.toFixed(2) : '—' },
        { label: 'Jury Score', key: 'jury_approval_count', format: (v, row) => `${v || 0}/${totalJuries || 3} (${row.average_score ? row.average_score.toFixed(2) : '—'})` }
      ];
    }

    const csvRows = [];
    // Header row
    csvRows.push(headers.map(h => `"${h.label}"`).join(','));

    // Data rows
    for (const row of data) {
      const values = headers.map(h => {
        let val = '';
        if (h.format) {
          val = h.format(row[h.key], row);
        } else {
          val = row[h.key];
        }
        const escaped = ('' + (val ?? '')).replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    }

    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) return <div className="dashboard-loading">Loading Admin Dashboard...</div>;

  return (
    <DashboardLayout
      title="Admin Dashboard"
      className="admin-dashboard-page"
      headerActions={
        <button className="admin-btn-logout" onClick={handleLogout}>
          LOG OUT <ArrowRight size={16} />
        </button>
      }
    >
      <div className="dashboard-content">
        {error && <div className="dashboard-error">{error}</div>}
        <br />
        {/* <h1 className="admin-main-heading">Admin</h1> */}

        {/* Applications Section */}
        <div className="dashboard-section applications-section">
          <div className="dashboard-section-header">
            <h3>Applications ({String(filteredApps.length).padStart(2, '0')})</h3>
            <div className="admin-header-actions">
              <div className="filter-dropdown-container" ref={appDropdownRef}>
                <button
                  className={`btn-filter ${appFilter !== 'ALL' ? 'active-filter' : ''}`}
                  onClick={() => setAppDropdownOpen(!appDropdownOpen)}
                >
                  FILTER <ChevronDown size={14} />
                </button>
                {appDropdownOpen && (
                  <div className="dropdown-menu" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    <button className={appFilter === 'ALL' ? 'active' : ''} onClick={() => { setAppFilter('ALL'); setAppDropdownOpen(false); }}>All</button>
                    <button className={appFilter === 'DRAFT' ? 'active' : ''} onClick={() => { setAppFilter('DRAFT'); setAppDropdownOpen(false); }}>Draft</button>
                    <button className={appFilter === 'SUBMITTED' ? 'active' : ''} onClick={() => { setAppFilter('SUBMITTED'); setAppDropdownOpen(false); }}>Submitted</button>
                    <button className={appFilter === 'UNDER_VALIDATOR_REVIEW' ? 'active' : ''} onClick={() => { setAppFilter('UNDER_VALIDATOR_REVIEW'); setAppDropdownOpen(false); }}>Under Validator Review</button>
                    <button className={appFilter === 'VALIDATOR_APPROVED' ? 'active' : ''} onClick={() => { setAppFilter('VALIDATOR_APPROVED'); setAppDropdownOpen(false); }}>Validator Approved</button>
                    <button className={appFilter === 'VALIDATOR_REJECTED' ? 'active' : ''} onClick={() => { setAppFilter('VALIDATOR_REJECTED'); setAppDropdownOpen(false); }}>Validator Rejected</button>
                    <button className={appFilter === 'UNDER_JURY_REVIEW' ? 'active' : ''} onClick={() => { setAppFilter('UNDER_JURY_REVIEW'); setAppDropdownOpen(false); }}>Under Jury Review</button>
                    <button className={appFilter === 'JURY_APPROVED' ? 'active' : ''} onClick={() => { setAppFilter('JURY_APPROVED'); setAppDropdownOpen(false); }}>Jury Approved</button>
                    <button className={appFilter === 'JURY_REJECTED' ? 'active' : ''} onClick={() => { setAppFilter('JURY_REJECTED'); setAppDropdownOpen(false); }}>Jury Rejected</button>
                  </div>
                )}
              </div>
              <button className="btn-download" onClick={() => handleDownloadCSV(filteredApps, 'apps')}>
                DOWNLOAD <Download size={14} />
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>App ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Validator score</th>
                  <th>Jury score</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedApps.map(a => (
                  <tr key={a.id}>
                    <td>{formatId(a.id)}</td>
                    <td>{a.user_name}</td>
                    <td>{a.user_email}</td>
                    <td>{a.company || '—'}</td>
                    <td>
                      <span className={`status-badge ${a.status.toLowerCase().replace('_', '-')}`}>
                        {a.status}
                      </span>
                    </td>
                    <td>
                      {a.validator_score ? (
                        <span>
                          <strong>{a.validator_score.toFixed(2)}</strong>
                          {a.validator_name && <span style={{ color: '#64748b', fontSize: '0.8rem' }}> by {a.validator_name}</span>}
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                    <td>
                      {a.jury_approval_count > 0 ? (
                        <span>
                          <strong>{a.jury_approval_count}/{totalJuries || 3}</strong> ({a.average_score ? a.average_score.toFixed(2) : '0.00'})
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>0/{totalJuries || 3} (—)</span>
                      )}
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button className="btn-action view" onClick={() => navigate(`/review/${a.id}`)} title="View Application">
                          <Eye size={16} />
                        </button>
                        <button className="btn-action edit" onClick={() => navigate(`/admin/edit-application/${a.id}`)} title="Edit Application">
                          <Edit size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredApps.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center">No applications found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination-container">
              <button
                className="btn-pagination"
                onClick={() => setAppPage(p => Math.max(1, p - 1))}
                disabled={appPage === 1}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {appPage} of {totalPages}
              </span>
              <button
                className="btn-pagination"
                onClick={() => setAppPage(p => Math.min(totalPages, p + 1))}
                disabled={appPage === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </div>


        {/* Jury Board Members Section */}
        <div className="dashboard-section jury-section">
          <div className="dashboard-section-header">
            <h3>Jury Board ({juryMembers.length})</h3>
            <div className="admin-header-actions">
              <button
                className="btn-download"
                style={{ background: '#2563eb', color: 'white', border: 'none' }}
                onClick={handleAddJuryMember}
              >
                ADD MEMBER
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Reorder</th>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Type</th>
                  <th>Sort Order</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {juryMembers.map((m, index) => (
                  <tr 
                    key={m.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDrop={(e) => handleDrop(e, index)}
                    onDragEnd={handleDragEnd}
                    className={draggedIndex === index ? 'dragging' : ''}
                  >
                    <td>
                      <div className="reorder-controls">
                        <div 
                          className="drag-handle" 
                          title="Drag to reorder"
                        >
                          <GripVertical size={16} />
                        </div>
                        <button 
                          className="btn-reorder-arrow" 
                          onClick={() => handleMoveUp(index)} 
                          disabled={index === 0}
                          title="Move Up"
                          type="button"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button 
                          className="btn-reorder-arrow" 
                          onClick={() => handleMoveDown(index)} 
                          disabled={index === juryMembers.length - 1}
                          title="Move Down"
                          type="button"
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>
                    </td>
                    <td>
                      {m.imageUrl ? (
                        <img
                          src={getFileUrl(m.imageUrl)}
                          alt={m.name}
                          style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', color: '#64748b' }}>
                          No image
                        </div>
                      )}
                    </td>
                    <td><strong>{m.name}</strong></td>
                    <td>{m.email}</td>
                    <td>{m.role}</td>
                    <td>
                      <span className={`admin-role-badge ${m.type.toLowerCase()}`}>
                        {m.type.toLowerCase()}
                      </span>
                    </td>
                    <td>{m.sortOrder}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="btn-action view"
                          onClick={() => handleViewJuryPassword(m)}
                          title="View Password"
                        >
                          <KeyRound size={16} />
                        </button>
                        <button className="btn-action edit" onClick={() => handleEditJuryMember(m)} title="Edit Member">
                          <Edit size={16} />
                        </button>
                        <button
                          className="btn-action view"
                          style={{ color: '#dc2626' }}
                          onClick={() => handleDeleteJuryMember(m.id, m.name)}
                          title="Delete Member"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-trash-2"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" /></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {juryMembers.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center">No jury members found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Registered Users Section */}
        <div className="dashboard-section users-section">
          <div className="dashboard-section-header">
            <h3>Registered Users({String(filteredUsers.length).padStart(2, '0')})</h3>
            <div className="admin-header-actions">
              <div className="filter-dropdown-container" ref={userDropdownRef}>
                <button
                  className={`btn-filter ${userFilter !== 'ALL' ? 'active-filter' : ''}`}
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                >
                  FILTER <ChevronDown size={14} />
                </button>
                {userDropdownOpen && (
                  <div className="dropdown-menu">
                    <button className={userFilter === 'ALL' ? 'active' : ''} onClick={() => { setUserFilter('ALL'); setUserDropdownOpen(false); }}>All</button>
                    <button className={userFilter === 'NEW' ? 'active' : ''} onClick={() => { setUserFilter('NEW'); setUserDropdownOpen(false); }}>Registered</button>
                    <button className={userFilter === 'DRAFT' ? 'active' : ''} onClick={() => { setUserFilter('DRAFT'); setUserDropdownOpen(false); }}>Draft</button>
                    <button className={userFilter === 'SUBMITTED' ? 'active' : ''} onClick={() => { setUserFilter('SUBMITTED'); setUserDropdownOpen(false); }}>Submitted</button>
                  </div>
                )}
              </div>
              <button className="btn-download" onClick={() => handleDownloadCSV(filteredUsers, 'users')}>
                DOWNLOAD <Download size={14} />
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Submission Time</th>
                  <th>First Name</th>
                  <th>Last Name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>App Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.map(u => (
                  <tr key={u.id}>
                    <td>{formatIST(u.submittedAt || u.createdAt)}</td>
                    <td>{u.firstName || '—'}</td>
                    <td>{u.lastName || '—'}</td>
                    <td>{u.email}</td>
                    <td>{u.mobile || '—'}</td>
                    <td>
                      <span className={`admin-role-badge ${u.applicationStatus ? (u.applicationStatus === 'DRAFT' ? 'draft' : 'submitted') : 'new'}`}>
                        {u.applicationStatus ? (u.applicationStatus === 'DRAFT' ? 'Draft' : 'Submitted') : 'Registered'}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button className="btn-action edit" onClick={() => handleEditUser(u)} title="Edit User">
                          <Edit size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan="7" className="text-center">No users found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalUserPages > 1 && (
            <div className="pagination-container">
              <button
                className="btn-pagination"
                onClick={() => setUserPage(p => Math.max(1, p - 1))}
                disabled={userPage === 1}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {userPage} of {totalUserPages}
              </span>
              <button
                className="btn-pagination"
                onClick={() => setUserPage(p => Math.min(totalUserPages, p + 1))}
                disabled={userPage === totalUserPages}
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Final Evaluation Sheet & Ranking Section */}
        <div className="dashboard-section standings-section">
          <div className="dashboard-section-header">
            <h3>Final Evaluation Sheet & Ranking</h3>
            <div className="admin-header-actions">
              <button className="btn-download" onClick={handleDownloadFinalSheetExcel}>
                DOWNLOAD EXCEL <Download size={14} />
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Validator Score</th>
                  {juriesList.map(j => (
                    <th key={j.id}>{j.name}</th>
                  ))}
                  <th>Final Score</th>
                  <th>Jury Approvals</th>
                </tr>
              </thead>
              <tbody>
                {getRankedApplications().map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.rank}</strong></td>
                    <td>{a.user_name}</td>
                    <td>{a.company || '—'}</td>
                    <td>
                      {a.validator_score ? (
                        <strong>{a.validator_score.toFixed(2)}</strong>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                    {juriesList.map(j => {
                      const rev = (a.jury_reviews || []).find(r => 
                        (r.jury_email || r.juryEmail || r.JuryEmail || '').toLowerCase() === (j.email || j.Email || '').toLowerCase()
                      );
                      return (
                        <td key={j.id}>
                          {rev ? <strong>{rev.weightedScore.toFixed(2)}</strong> : <span style={{ color: '#94a3b8' }}>—</span>}
                        </td>
                      );
                    })}
                    <td>
                      {a.average_score ? (
                        <strong>{a.average_score.toFixed(2)}</strong>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                    <td>
                      <strong>{a.jury_approval_count}/{totalJuries || 3}</strong>
                    </td>
                  </tr>
                ))}
                {getRankedApplications().length === 0 && (
                  <tr>
                    <td colSpan={6 + juriesList.length} className="text-center">No JURY_APPROVED applications to rank.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {showUserModal && (

        <div className="modal-overlay">
          <div className="modal-container user-edit-modal">
            <div className="modal-header">
              <h3>Edit User: {selectedUser?.firstName} {selectedUser?.lastName}</h3>
              <button className="modal-close-btn" onClick={() => { setShowUserModal(false); setShowUserPassword(false); }}>&times;</button>
            </div>
            <form onSubmit={handleUserSubmit} className="user-edit-form">
              {userModalError && <div className="dashboard-error">{userModalError}</div>}

              <div className="form-row">
                <div className="form-group">
                  <label className="modal-label">First Name *</label>
                  <input
                    type="text"
                    required
                    value={userForm.firstName}
                    onChange={(e) => setUserForm(prev => ({ ...prev, firstName: e.target.value }))}
                    className="modal-input"
                  />
                </div>
                <div className="form-group">
                  <label className="modal-label">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={userForm.lastName}
                    onChange={(e) => setUserForm(prev => ({ ...prev, lastName: e.target.value }))}
                    className="modal-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="modal-label">Email *</label>
                <input
                  type="email"
                  required
                  value={userForm.email}
                  onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                  className="modal-input"
                />
              </div>

              <div className="form-group">
                <label className="modal-label">Mobile</label>
                <input
                  type="text"
                  value={userForm.mobile || ''}
                  onChange={(e) => setUserForm(prev => ({ ...prev, mobile: e.target.value }))}
                  className="modal-input"
                />
              </div>



              <div className="form-group">
                <label className="modal-label">Password (leave blank to keep unchanged)</label>
                <div className="password-input-wrapper">
                  <input
                    type={showUserPassword ? "text" : "password"}
                    placeholder="New password"
                    value={userForm.password}
                    onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                    className="modal-input"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowUserPassword(!showUserPassword)}
                    aria-label={showUserPassword ? "Hide password" : "Show password"}
                  >
                    {showUserPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-modal-cancel" onClick={() => { setShowUserModal(false); setShowUserPassword(false); }}>Cancel</button>
                <button type="submit" className="btn-modal-save" disabled={userModalSubmitting}>
                  {userModalSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showJuryModal && (
        <div className="modal-overlay">
          <div className="modal-container user-edit-modal">
            <div className="modal-header">
              <h3>{selectedJuryMember ? 'Edit Jury Board Profile' : 'Add Jury Board Profile'}</h3>
              <button className="modal-close-btn" onClick={handleCloseJuryModal}>&times;</button>
            </div>
            <form onSubmit={handleJurySubmit} className="user-edit-form">
              {juryModalError && <div className="dashboard-error">{juryModalError}</div>}

              {/* Row 1: Name and Email */}
              <div className="form-row">
                <div className="form-group">
                  <label className="modal-label">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={juryForm.name}
                    onChange={(e) => setJuryForm(prev => ({ ...prev, name: e.target.value }))}
                    className="modal-input"
                    placeholder="Enter full name"
                  />
                </div>
                <div className="form-group">
                  <label className="modal-label">Login Email *</label>
                  <input
                    type="email"
                    required
                    value={juryForm.email}
                    onChange={(e) => setJuryForm(prev => ({ ...prev, email: e.target.value }))}
                    className="modal-input"
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              {/* Row 2: Designation and Password */}
              <div className="form-row">
                <div className="form-group">
                  <label className="modal-label">Designation / Role *</label>
                  <input
                    type="text"
                    required
                    value={juryForm.role}
                    onChange={(e) => setJuryForm(prev => ({ ...prev, role: e.target.value }))}
                    className="modal-input"
                    placeholder="e.g. Managing Director"
                  />
                </div>
                <div className="form-group">
                  <label className="modal-label">Login Password {selectedJuryMember ? '(optional)' : '*'}</label>
                  <div className="password-input-wrapper">
                    <input
                      type={showJuryPassword ? "text" : "password"}
                      required={!selectedJuryMember}
                      value={juryForm.password}
                      onChange={(e) => {
                        juryPasswordTouchedRef.current = true;
                        setJuryForm(prev => ({ ...prev, password: e.target.value }));
                      }}
                      className="modal-input"
                      placeholder={
                        selectedJuryMember
                          ? (loadingJuryPassword
                              ? "Loading password..."
                              : (juryHasStoredPassword ? "Leave blank to keep current password" : "Not saved yet — enter password to set"))
                          : "Enter login password"
                      }
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowJuryPassword(!showJuryPassword)}
                      aria-label={showJuryPassword ? "Hide password" : "Show password"}
                      title={showJuryPassword ? "Hide password" : "View password"}
                    >
                      {showJuryPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Row 3: Board Role Type and Sort Order */}
              <div className="form-row">
                <div className="form-group">
                  <label className="modal-label">Board Role Type *</label>
                  <select
                    value={juryForm.type}
                    onChange={(e) => setJuryForm(prev => ({ ...prev, type: e.target.value }))}
                    className="modal-select"
                  >
                    <option value="JURY">Jury Member</option>
                    <option value="VALIDATOR">Validator</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="modal-label">Display Sort Order</label>
                  <input
                    type="number"
                    value={juryForm.sortOrder}
                    onChange={(e) => setJuryForm(prev => ({ ...prev, sortOrder: parseInt(e.target.value) || 0 }))}
                    className="modal-input"
                    min="0"
                  />
                </div>
              </div>

              {/* Row: Instagram Link */}
              <div className="form-row">
                <div className="form-group" style={{ width: '100%' }}>
                  <label className="modal-label">Instagram Link (optional)</label>
                  <input
                    type="url"
                    value={juryForm.instagramUrl}
                    onChange={(e) => setJuryForm(prev => ({ ...prev, instagramUrl: e.target.value }))}
                    className="modal-input"
                    placeholder="https://instagram.com/username"
                  />
                </div>
              </div>

              {/* Row 4: Custom Image Dropzone with Preview */}
              <div className="form-group">
                <label className="modal-label">Profile Photo *</label>
                <p className="jury-image-help-text">
                  Allowed formats: JPG, JPEG, PNG, WEBP. Max size: 5MB. Recommended: Square dimensions (e.g. 400x400 px).
                </p>
                <div className="jury-image-preview-container">
                  {imagePreviewUrl ? (
                    <div className="jury-image-preview">
                      <img src={imagePreviewUrl} alt="Jury Member Preview" />
                    </div>
                  ) : (
                    <div className="jury-image-preview-placeholder">
                      <span>No photo</span>
                    </div>
                  )}
                  <div className="file-dropzone" style={{ flex: 1 }}>
                    <input
                      type="file"
                      id="jury-image-upload"
                      accept="image/jpeg, image/png, image/webp"
                      required={!selectedJuryMember || !selectedJuryMember.imageUrl}
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) {
                            alert("Image file size exceeds the 5MB limit.");
                            e.target.value = null;
                            return;
                          }
                          const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
                          if (!allowedTypes.includes(file.type)) {
                            alert("Only JPG, JPEG, PNG, and WEBP formats are allowed.");
                            e.target.value = null;
                            return;
                          }
                          setJuryForm(prev => ({ ...prev, imageFile: file }));
                          if (imagePreviewUrl && imagePreviewUrl.startsWith('blob:')) {
                            URL.revokeObjectURL(imagePreviewUrl);
                          }
                          setImagePreviewUrl(URL.createObjectURL(file));
                        }
                      }}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="jury-image-upload" className="dropzone-label">
                      <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="upload-icon" style={{ color: '#2563eb', marginBottom: '4px' }}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
                      <span>{juryForm.imageFile ? juryForm.imageFile.name : (selectedJuryMember ? "Click to change profile picture" : "Click to select profile picture")}</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-modal-cancel" onClick={handleCloseJuryModal}>Cancel</button>
                <button type="submit" className="btn-modal-save" disabled={juryModalSubmitting}>
                  {juryModalSubmitting ? 'Saving...' : 'Save Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showViewPasswordModal && viewPasswordMember && (
        <div className="modal-overlay">
          <div className="modal-container user-edit-modal" style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h3>Jury Member Password</h3>
              <button className="modal-close-btn" onClick={() => setShowViewPasswordModal(false)}>&times;</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '8px' }}>
              <div>
                <div className="modal-label">Member</div>
                <div style={{ fontWeight: 600, color: '#0f172a' }}>{viewPasswordMember.name}</div>
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{viewPasswordMember.email}</div>
              </div>

              {viewPasswordData.loading ? (
                <div style={{ color: '#64748b', fontSize: '0.9rem', padding: '12px 0' }}>Loading password...</div>
              ) : viewPasswordData.error ? (
                <div className="dashboard-error" style={{ marginBottom: 0 }}>{viewPasswordData.error}</div>
              ) : viewPasswordData.hasPassword ? (
                <div>
                  <label className="modal-label">Set Password</label>
                  <div className="password-input-wrapper">
                    <input
                      type={revealModalPassword ? 'text' : 'password'}
                      readOnly
                      value={viewPasswordData.password}
                      className="modal-input"
                      style={{ paddingRight: '5rem' }}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      style={{ right: '2.5rem' }}
                      onClick={() => setRevealModalPassword(prev => !prev)}
                      title={revealModalPassword ? 'Hide password' : 'Show password'}
                    >
                      {revealModalPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={handleCopyPassword}
                      title={copiedPassword ? 'Copied!' : 'Copy password'}
                    >
                      {copiedPassword ? <Check size={18} color="#16a34a" /> : <Copy size={18} />}
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', fontSize: '0.875rem', color: '#475569' }}>
                  No viewable password is saved for this member yet. Click <strong>Set Password</strong> to set or update their password so it can be viewed here.
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn-modal-cancel" onClick={() => setShowViewPasswordModal(false)}>
                  Close
                </button>
                {!viewPasswordData.loading && !viewPasswordData.hasPassword && (
                  <button
                    type="button"
                    className="btn-modal-save"
                    onClick={() => {
                      const member = viewPasswordMember;
                      setShowViewPasswordModal(false);
                      handleEditJuryMember(member);
                    }}
                  >
                    Set Password
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showJuryDeleteConfirm && juryToDelete && (
        <div className="modal-overlay">
          <div className="modal-container confirm-modal" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3 style={{ color: '#dc2626', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-alert-triangle"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><line x1="12" x2="12" y1="9" y2="13" /><line x1="12" x2="12.01" y1="17" y2="17" /></svg>
                Confirm Deletion
              </h3>
              <button className="modal-close-btn" onClick={() => { setShowJuryDeleteConfirm(false); setJuryToDelete(null); }}>&times;</button>
            </div>
            <div className="confirm-modal-body" style={{ margin: '15px 0', color: '#475569', fontSize: '0.95rem', lineHeight: '1.5' }}>
              <p>Are you sure you want to remove <strong>{juryToDelete.name}</strong> from the Jury Board?</p>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '8px' }}>This action is permanent and cannot be undone.</p>
            </div>
            <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => { setShowJuryDeleteConfirm(false); setJuryToDelete(null); }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-modal-save danger"
                onClick={confirmDeleteJuryMember}
                disabled={juryDeleteSubmitting}
              >
                {juryDeleteSubmitting ? 'Deleting...' : 'Delete Member'}
              </button>
            </div>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
}

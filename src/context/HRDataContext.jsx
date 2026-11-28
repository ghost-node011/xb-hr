import { createContext, useContext, useEffect, useState } from "react";
import {
  getEmployee as getEmployeeUtil,
  getDirectReports as getDirectReportsUtil,
  getAllReports as getAllReportsUtil,
} from "../data/employees";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";
import { BrandLogo } from "../components/BrandLogo";

const HRDataContext = createContext(null);

function groupOnboardingTasks(tasks) {
  const plans = {};
  for (const task of tasks) {
    (plans[task.newHireId] ??= []).push(task);
  }
  return plans;
}

function deriveLeaveBalances(employees) {
  return Object.fromEntries(employees.map((e) => [e.id, e.leaveBalances]));
}

const EMPTY_STATE = {
  settings: null,
  employees: [],
  leaveBalances: {},
  leaveRequests: [],
  wfhRequests: [],
  attendanceRecords: [],
  onboardingPlans: {},
  kudos: [],
  announcements: [],
  holidays: [],
};

export function HRDataProvider({ children }) {
  const { currentUser, refreshCurrentUser } = useAuth();
  const [state, setState] = useState(EMPTY_STATE);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);

  async function loadAll() {
    setStatus("loading");
    setError(null);
    try {
      const [settings, employees, leaveRequests, wfhRequests, attendanceRecords, onboardingTasks, kudos, announcements, holidays] =
        await Promise.all([
          api.getSettings(),
          api.getEmployees(),
          api.getLeaveRequests(),
          api.getWfhRequests(),
          api.getAttendance(),
          api.getOnboardingTasks(),
          api.getKudos(),
          api.getAnnouncements(),
          api.getHolidays(),
        ]);
      setState({
        settings,
        employees,
        leaveBalances: deriveLeaveBalances(employees),
        leaveRequests,
        wfhRequests,
        attendanceRecords,
        onboardingPlans: groupOnboardingTasks(onboardingTasks),
        kudos,
        announcements,
        holidays,
      });
      setStatus("ready");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  useEffect(() => {
    if (currentUser) {
      loadAll();
    } else {
      setState(EMPTY_STATE);
      setStatus("idle");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  function getEmployee(id) {
    return getEmployeeUtil(state.employees, id);
  }

  function getDirectReports(managerId) {
    return getDirectReportsUtil(state.employees, managerId);
  }

  function getAllReports(managerId) {
    return getAllReportsUtil(state.employees, managerId);
  }

  async function addEmployee(input) {
    const employee = await api.addEmployee(input);
    const [employees, onboardingTasks] = await Promise.all([api.getEmployees(), api.getOnboardingTasks()]);
    setState((s) => ({
      ...s,
      employees,
      leaveBalances: deriveLeaveBalances(employees),
      onboardingPlans: groupOnboardingTasks(onboardingTasks),
    }));
    return employee;
  }

  async function applyLeave(input) {
    await api.applyLeave(input);
    const leaveRequests = await api.getLeaveRequests();
    setState((s) => ({ ...s, leaveRequests }));
  }

  async function decideLeave(id, decisionStatus, comment) {
    await api.decideLeave(id, decisionStatus, comment);
    const [leaveRequests, employees] = await Promise.all([api.getLeaveRequests(), api.getEmployees()]);
    setState((s) => ({ ...s, leaveRequests, employees, leaveBalances: deriveLeaveBalances(employees) }));
  }

  async function applyWfh(input) {
    await api.applyWfh(input);
    const wfhRequests = await api.getWfhRequests();
    setState((s) => ({ ...s, wfhRequests }));
  }

  async function decideWfh(id, decisionStatus, comment) {
    await api.decideWfh(id, decisionStatus, comment);
    const wfhRequests = await api.getWfhRequests();
    setState((s) => ({ ...s, wfhRequests }));
  }

  async function checkIn(employeeId) {
    await api.checkIn(employeeId);
    const attendanceRecords = await api.getAttendance();
    setState((s) => ({ ...s, attendanceRecords }));
  }

  async function checkOut(employeeId) {
    await api.checkOut(employeeId);
    const attendanceRecords = await api.getAttendance();
    setState((s) => ({ ...s, attendanceRecords }));
  }

  async function markWFH(employeeId) {
    await api.markWfh(employeeId);
    const attendanceRecords = await api.getAttendance();
    setState((s) => ({ ...s, attendanceRecords }));
  }

  async function updateOnboardingTask(_employeeId, taskId, taskStatus) {
    await api.updateOnboardingTask(taskId, taskStatus);
    const onboardingTasks = await api.getOnboardingTasks();
    setState((s) => ({ ...s, onboardingPlans: groupOnboardingTasks(onboardingTasks) }));
  }

  async function updateOnboardingNote(taskId, note) {
    await api.updateOnboardingNote(taskId, note);
    const onboardingTasks = await api.getOnboardingTasks();
    setState((s) => ({ ...s, onboardingPlans: groupOnboardingTasks(onboardingTasks) }));
  }

  async function updateSettings(input) {
    const settings = await api.updateSettings(input);
    // Accrual quotas are derived from these rules, so employees are
    // refetched alongside them rather than left showing stale balances.
    const employees = await api.getEmployees();
    setState((s) => ({ ...s, settings, employees, leaveBalances: deriveLeaveBalances(employees) }));
  }

  async function resetSettings() {
    const settings = await api.resetSettings();
    const employees = await api.getEmployees();
    setState((s) => ({ ...s, settings, employees, leaveBalances: deriveLeaveBalances(employees) }));
    return settings;
  }

  async function setWorkReporters(employeeId, workReporterIds) {
    await api.setWorkReporters(employeeId, workReporterIds);
    const employees = await api.getEmployees();
    setState((s) => ({ ...s, employees, leaveBalances: deriveLeaveBalances(employees) }));
  }

  async function setPolicyExempt(employeeId, policyExempt) {
    await api.setPolicyExempt(employeeId, policyExempt);
    const employees = await api.getEmployees();
    setState((s) => ({ ...s, employees, leaveBalances: deriveLeaveBalances(employees) }));
  }

  async function setProjectManager(employeeId, canManageProjects) {
    await api.setProjectManager(employeeId, canManageProjects);
    const employees = await api.getEmployees();
    setState((s) => ({ ...s, employees, leaveBalances: deriveLeaveBalances(employees) }));
  }

  async function setProbation(employeeId, employmentStatus, probationEndDate) {
    await api.setProbation(employeeId, employmentStatus, probationEndDate);
    const employees = await api.getEmployees();
    setState((s) => ({ ...s, employees, leaveBalances: deriveLeaveBalances(employees) }));
  }

  async function claimEmergency(employeeId, date, reason) {
    await api.claimEmergency(employeeId, date, reason);
    const attendanceRecords = await api.getAttendance();
    setState((s) => ({ ...s, attendanceRecords }));
  }

  async function completeOnboarding(employeeId) {
    await api.completeOnboarding(employeeId);
    const [employees, onboardingTasks] = await Promise.all([api.getEmployees(), api.getOnboardingTasks()]);
    setState((s) => ({
      ...s,
      employees,
      leaveBalances: deriveLeaveBalances(employees),
      onboardingPlans: groupOnboardingTasks(onboardingTasks),
    }));
    // Finishing your own onboarding changes what the app shows you.
    if (employeeId === currentUser?.id) await refreshCurrentUser();
  }

  // --- HR tools ---------------------------------------------------------------

  async function refreshEmployees() {
    const employees = await api.getEmployees();
    setState((s) => ({ ...s, employees, leaveBalances: deriveLeaveBalances(employees) }));
    return employees;
  }

  async function updateEmployee(employeeId, input) {
    await api.updateEmployee(employeeId, input);
    await refreshEmployees();
    if (employeeId === currentUser?.id) await refreshCurrentUser();
  }

  /** Returns `{ email, tempPassword }` for HR to pass on. */
  function resetPassword(employeeId) {
    return api.resetPassword(employeeId);
  }

  async function addLeaveAdjustment(employeeId, input) {
    await api.addLeaveAdjustment(employeeId, input);
    await refreshEmployees();
  }

  async function removeLeaveAdjustment(employeeId, adjustmentId) {
    await api.removeLeaveAdjustment(employeeId, adjustmentId);
    await refreshEmployees();
  }

  async function setAttendance(employeeId, date, input) {
    await api.setAttendance(employeeId, date, input);
    const attendanceRecords = await api.getAttendance();
    setState((s) => ({ ...s, attendanceRecords }));
  }

  async function deleteAttendance(employeeId, date) {
    await api.deleteAttendance(employeeId, date);
    const attendanceRecords = await api.getAttendance();
    setState((s) => ({ ...s, attendanceRecords }));
  }

  async function refreshHolidays() {
    const holidays = await api.getHolidays();
    setState((s) => ({ ...s, holidays }));
  }

  async function addHoliday(input) {
    await api.addHoliday(input);
    await refreshHolidays();
  }

  async function updateHoliday(id, input) {
    await api.updateHoliday(id, input);
    await refreshHolidays();
  }

  async function deleteHoliday(id) {
    await api.deleteHoliday(id);
    await refreshHolidays();
  }

  async function addOnboardingTask(input) {
    await api.addOnboardingTask(input);
    const onboardingTasks = await api.getOnboardingTasks();
    setState((s) => ({ ...s, onboardingPlans: groupOnboardingTasks(onboardingTasks) }));
  }

  async function deleteOnboardingTask(id) {
    await api.deleteOnboardingTask(id);
    const onboardingTasks = await api.getOnboardingTasks();
    setState((s) => ({ ...s, onboardingPlans: groupOnboardingTasks(onboardingTasks) }));
  }

  /** Re-reads settings, e.g. after the handbook changes. */
  async function refreshSettings() {
    const settings = await api.getSettings();
    setState((s) => ({ ...s, settings }));
  }

  async function addKudos(input) {
    await api.addKudos(input);
    const kudos = await api.getKudos();
    setState((s) => ({ ...s, kudos }));
  }

  async function toggleLike(kudosId, employeeId) {
    await api.toggleLike(kudosId, employeeId);
    const kudos = await api.getKudos();
    setState((s) => ({ ...s, kudos }));
  }

  async function addAnnouncement(input) {
    await api.addAnnouncement(input);
    const announcements = await api.getAnnouncements();
    setState((s) => ({ ...s, announcements }));
  }

  if (!currentUser) {
    // Not logged in — nothing here needs HR data (Login doesn't call
    // useHRData, and RequireAuth redirects before any page that would).
    return children;
  }

  if (status === "loading" || status === "idle") {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background">
        <BrandLogo className="h-12 w-12 animate-pulse object-contain" />
        <p className="text-sm text-muted-foreground">Loading Xpand Bharat HR…</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <p className="text-sm font-medium text-danger">Couldn't reach the Xpand Bharat HR API.</p>
        <p className="max-w-sm text-xs text-muted-foreground">{error}</p>
        <button
          type="button"
          onClick={loadAll}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <HRDataContext.Provider
      value={{
        ...state,
        getEmployee,
        getDirectReports,
        getAllReports,
        addEmployee,
        applyLeave,
        decideLeave,
        applyWfh,
        decideWfh,
        checkIn,
        checkOut,
        markWFH,
        updateOnboardingTask,
        updateOnboardingNote,
        completeOnboarding,
        updateSettings,
        resetSettings,
        setProbation,
        setWorkReporters,
        setProjectManager,
        setPolicyExempt,
        claimEmergency,
        addKudos,
        toggleLike,
        addAnnouncement,
        updateEmployee,
        resetPassword,
        addLeaveAdjustment,
        removeLeaveAdjustment,
        setAttendance,
        deleteAttendance,
        addHoliday,
        updateHoliday,
        deleteHoliday,
        addOnboardingTask,
        deleteOnboardingTask,
        refreshSettings,
      }}
    >
      {children}
    </HRDataContext.Provider>
  );
}

export function useHRData() {
  const ctx = useContext(HRDataContext);
  if (!ctx) throw new Error("useHRData must be used within HRDataProvider");
  return ctx;
}

import { useState } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import MenuIcon from "@mui/icons-material/Menu";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";

import { useAuth } from "../context/useAuth.js";
import { logout } from "../api/performanceApi.js";
import OverdueOneOnOnePrompt from "./OverdueOneOnOnePrompt.jsx";
import {
    CaptureDrawerProvider,
    useCapture,
} from "./CaptureDrawer.jsx";

// Phase 3: the desktop navigation is a 64px icon rail (labels hidden),
// expandable on demand. Two nav items never justified 240px of permanent
// width; the freed space goes to evidence tables and harvest grids.
const railWidth = 64;
const drawerWidth = 240;

function RailItem({ to, selected, label, icon, collapsed, onNavigate }) {
  const button = (
    <ListItemButton
      component={RouterLink}
      to={to}
      selected={selected}
      onClick={onNavigate}
      sx={{
        minHeight: 48,
        borderRadius: 2,
        justifyContent: collapsed ? "center" : "initial",
        px: collapsed ? 1.5 : 2,
      }}
    >
      <ListItemIcon sx={{ minWidth: collapsed ? 0 : 40, justifyContent: "center" }}>
        {icon}
      </ListItemIcon>
      {!collapsed && <ListItemText primary={label} />}
    </ListItemButton>
  );

  if (!collapsed) {
    return button;
  }

  // Collapsed rail items carry a tooltip so the icon-only affordance is not
  // guesswork.
  return (
    <Tooltip title={label} placement="right">
      {button}
    </Tooltip>
  );
}

function Navigation({ collapsed, onToggleCollapsed, onNavigate }) {
  const location = useLocation();
  const { user } = useAuth();
  const isEngineer = user?.role === "engineer";

  return (
    <List sx={{ px: 1 }}>
      {isEngineer ? (
        <RailItem
          to={`/engineers/${user.engineerId}`}
          selected={location.pathname.startsWith("/engineers/")}
          label="My Profile"
          icon={<PersonOutlinedIcon />}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
      ) : (
        <>
          <RailItem
            to="/"
            selected={location.pathname === "/" || location.pathname.startsWith("/engineers/")}
            label="Dashboard"
            icon={<DashboardOutlinedIcon />}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
          <RailItem
            to="/settings"
            selected={location.pathname === "/settings"}
            label="Settings"
            icon={<SettingsOutlinedIcon />}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        </>
      )}

      {/* Expand/collapse lives below the nav items so it never shifts them.
          The mobile drawer has no rail to collapse, so it omits the toggle. */}
      {!isEngineer && onToggleCollapsed && (
        <ListItemButton
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          sx={{
            minHeight: 44,
            borderRadius: 2,
            justifyContent: collapsed ? "center" : "initial",
            px: collapsed ? 1.5 : 2,
          }}
        >
          <ListItemIcon sx={{ minWidth: collapsed ? 0 : 40, justifyContent: "center" }}>
            {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          </ListItemIcon>
          {!collapsed && <ListItemText primary="Collapse" primaryTypographyProps={{ variant: "body2" }} />}
        </ListItemButton>
      )}
    </List>
  );
}

function SessionBar() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const { openCapture } = useCapture();

  if (!user) {
    return null;
  }

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // The session may already be gone; clear local state regardless.
    }
    setUser(null);
    navigate("/login", { replace: true });
  }

  return (
    <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1 }}>
      {/* Phase 1: capture is always one click away from anywhere in the app,
          not scrolled to the bottom of the dashboard. */}
      <Button
        size="small"
        variant="contained"
        onClick={() => openCapture()}
      >
        Log evidence
      </Button>
      <Typography variant="body2" color="text.secondary">
        {user.name || user.email}
      </Typography>
      <Button
        size="small"
        startIcon={<LogoutOutlinedIcon />}
        onClick={handleLogout}
      >
        Log out
      </Button>
    </Box>
  );
}

function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  // Rail expansion state persists across reloads alongside the dashboard
  // panel collapse state (Phase 1 convention).
  const [railExpanded, setRailExpanded] = useState(() => {
    try {
      return window.localStorage.getItem("shell.railExpanded") === "true";
    } catch {
      return false;
    }
  });

  function toggleRail() {
    setRailExpanded((current) => {
      try {
        window.localStorage.setItem("shell.railExpanded", String(!current));
      } catch {
        // Storage unavailable: the toggle still works, it just does not
        // persist.
      }
      return !current;
    });
  }

  const desktopWidth = railExpanded ? drawerWidth : railWidth;

  return (
    // The capture drawer provider wraps the whole shell so the app-bar
    // button, page CTAs, and table-row edit actions share one drawer.
    <CaptureDrawerProvider>
      <Box sx={{ display: "flex", minHeight: "100vh" }}>
        <AppBar
          position="fixed"
          color="default"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider", zIndex: (theme) => theme.zIndex.drawer + 1 }}
        >
          <Toolbar>
            <IconButton
              edge="start"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              sx={{ mr: 1, display: { md: "none" } }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" component="div">
              Engineering Manager OS
            </Typography>
            <SessionBar />
          </Toolbar>
        </AppBar>

        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ display: { xs: "block", md: "none" }, "& .MuiDrawer-paper": { width: drawerWidth } }}
        >
          <Toolbar />
          <Navigation collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </Drawer>

        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            width: desktopWidth,
            flexShrink: 0,
            transition: (theme) =>
              theme.transitions.create("width", {
                easing: theme.transitions.easing.sharp,
                duration: theme.transitions.duration.leavingScreen,
              }),
            "& .MuiDrawer-paper": {
              width: desktopWidth,
              boxSizing: "border-box",
              transition: (theme) =>
                theme.transitions.create("width", {
                  easing: theme.transitions.easing.sharp,
                  duration: theme.transitions.duration.leavingScreen,
                }),
              overflowX: "hidden",
            },
          }}
          open
        >
          <Toolbar />
          <Navigation
            collapsed={!railExpanded}
            onToggleCollapsed={toggleRail}
          />
        </Drawer>

        {/* Overdue 1:1s panel docks on the left, beside the nav rail and
            above the main content. Non-modal: the manager can open any
            flagged 1:1 directly instead of clicking through a dialog. */}
        <OverdueOneOnOnePrompt />

        <Box component="div" role="main" sx={{ flexGrow: 1, minWidth: 0, pt: 8 }}>
          {children}
        </Box>
      </Box>
    </CaptureDrawerProvider>
  );
}

export default AppShell;

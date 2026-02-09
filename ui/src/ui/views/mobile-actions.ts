import { html, nothing } from "lit";
import type { ChannelsStatusSnapshot, ChannelAccountSnapshot, PresenceEntry } from "../types.ts";
import { formatRelativeTimestamp, formatDurationHuman } from "../format.ts";
import { formatNextRun } from "../presenter.ts";

export type MobileActionsProps = {
  connected: boolean;
  uptimeMs: number | null;
  presenceCount: number;
  sessionsCount: number | null;
  cronEnabled: boolean | null;
  cronNext: number | null;
  channelsSnapshot: ChannelsStatusSnapshot | null;
  channelsLoading: boolean;
  nodes: Array<Record<string, unknown>>;
  chatSending: boolean;
  chatRunId: string | null;
  lastError: string | null;
  onNavigate: (tab: string) => void;
  onSendQuickMessage: (message: string) => void;
  onAbortChat: () => void;
  onRefresh: () => void;
};

function channelSummary(snapshot: ChannelsStatusSnapshot | null): {
  total: number;
  connected: number;
  channels: Array<{ id: string; label: string; connected: boolean; running: boolean }>;
} {
  if (!snapshot) {
    return { total: 0, connected: 0, channels: [] };
  }
  const channels: Array<{ id: string; label: string; connected: boolean; running: boolean }> = [];
  for (const channelId of snapshot.channelOrder) {
    const accounts = snapshot.channelAccounts[channelId] ?? [];
    const label = snapshot.channelLabels[channelId] ?? channelId;
    for (const account of accounts) {
      channels.push({
        id: `${channelId}/${account.accountId}`,
        label: account.name ? `${label} (${account.name})` : label,
        connected: account.connected === true,
        running: account.running === true,
      });
    }
  }
  return {
    total: channels.length,
    connected: channels.filter((c) => c.connected).length,
    channels,
  };
}

export function renderMobileActions(props: MobileActionsProps) {
  const uptime = props.uptimeMs ? formatDurationHuman(props.uptimeMs) : "n/a";
  const chSummary = channelSummary(props.channelsSnapshot);
  const isAgentRunning = Boolean(props.chatRunId);

  return html`
    <!-- Status Banner -->
    <section class="mobile-status-banner">
      <div class="mobile-status-indicator ${props.connected ? "mobile-status--ok" : "mobile-status--offline"}">
        <span class="mobile-status-dot ${props.connected ? "ok" : ""}"></span>
        <span>${props.connected ? "Gateway Connected" : "Gateway Offline"}</span>
      </div>
      ${props.lastError ? html`<div class="mobile-status-error">${props.lastError}</div>` : nothing}
    </section>

    <!-- Quick Stats -->
    <section class="mobile-stats">
      <button class="mobile-stat-card" @click=${() => props.onNavigate("overview")}>
        <div class="mobile-stat-value ${props.connected ? "ok" : "warn"}">${uptime}</div>
        <div class="mobile-stat-label">Uptime</div>
      </button>
      <button class="mobile-stat-card" @click=${() => props.onNavigate("channels")}>
        <div class="mobile-stat-value">${chSummary.connected}/${chSummary.total}</div>
        <div class="mobile-stat-label">Channels</div>
      </button>
      <button class="mobile-stat-card" @click=${() => props.onNavigate("sessions")}>
        <div class="mobile-stat-value">${props.sessionsCount ?? "–"}</div>
        <div class="mobile-stat-label">Sessions</div>
      </button>
      <button class="mobile-stat-card" @click=${() => props.onNavigate("nodes")}>
        <div class="mobile-stat-value">${props.nodes.length}</div>
        <div class="mobile-stat-label">Nodes</div>
      </button>
    </section>

    <!-- Agent Control -->
    <section class="card mobile-card">
      <div class="card-title">Agent Control</div>
      <div class="mobile-agent-status">
        ${isAgentRunning
          ? html`
            <div class="mobile-agent-running">
              <span class="mobile-pulse"></span>
              Agent is running
            </div>
            <button class="btn btn--danger mobile-btn-full" @click=${() => props.onAbortChat()}>
              Abort Agent
            </button>
          `
          : html`
            <div class="muted">No active agent run.</div>
          `
        }
      </div>
      <div class="mobile-quick-commands">
        <button
          class="btn mobile-btn-full"
          ?disabled=${!props.connected || props.chatSending}
          @click=${() => props.onSendQuickMessage("/status")}
        >
          Check Status
        </button>
        <button
          class="btn mobile-btn-full"
          ?disabled=${!props.connected || props.chatSending}
          @click=${() => props.onNavigate("chat")}
        >
          Open Chat
        </button>
      </div>
    </section>

    <!-- Channel Health -->
    <section class="card mobile-card">
      <div class="mobile-card-header">
        <div class="card-title">Channel Health</div>
        <button class="btn btn--sm" @click=${() => props.onNavigate("channels")}>Manage</button>
      </div>
      ${props.channelsLoading
        ? html`<div class="muted">Loading...</div>`
        : chSummary.channels.length === 0
          ? html`<div class="muted">No channels configured.</div>`
          : html`
            <div class="mobile-channel-list">
              ${chSummary.channels.map(
                (ch) => html`
                  <div class="mobile-channel-row">
                    <span class="mobile-channel-dot ${ch.connected ? "ok" : ch.running ? "warn" : ""}"></span>
                    <span class="mobile-channel-name">${ch.label}</span>
                    <span class="mobile-channel-badge ${ch.connected ? "ok" : ch.running ? "warn" : "danger"}">
                      ${ch.connected ? "Connected" : ch.running ? "Running" : "Stopped"}
                    </span>
                  </div>
                `,
              )}
            </div>
          `
      }
    </section>

    <!-- Cron Status -->
    <section class="card mobile-card">
      <div class="mobile-card-header">
        <div class="card-title">Scheduled Jobs</div>
        <button class="btn btn--sm" @click=${() => props.onNavigate("cron")}>View</button>
      </div>
      <div class="mobile-cron-status">
        <span class="muted">Cron:</span>
        <span class="${props.cronEnabled ? "ok" : "warn"}">
          ${props.cronEnabled == null ? "n/a" : props.cronEnabled ? "Enabled" : "Disabled"}
        </span>
        ${props.cronNext
          ? html`<span class="muted"> · Next: ${formatNextRun(props.cronNext)}</span>`
          : nothing
        }
      </div>
    </section>

    <!-- Quick Navigation -->
    <section class="mobile-quick-nav">
      <button class="mobile-nav-tile" @click=${() => props.onNavigate("agents")}>
        <span class="mobile-nav-icon">
          <svg viewBox="0 0 24 24"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /></svg>
        </span>
        <span>Agents</span>
      </button>
      <button class="mobile-nav-tile" @click=${() => props.onNavigate("skills")}>
        <span class="mobile-nav-icon">
          <svg viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>
        </span>
        <span>Skills</span>
      </button>
      <button class="mobile-nav-tile" @click=${() => props.onNavigate("usage")}>
        <span class="mobile-nav-icon">
          <svg viewBox="0 0 24 24"><line x1="12" x2="12" y1="20" y2="10" /><line x1="18" x2="18" y1="20" y2="4" /><line x1="6" x2="6" y1="20" y2="16" /></svg>
        </span>
        <span>Usage</span>
      </button>
      <button class="mobile-nav-tile" @click=${() => props.onNavigate("config")}>
        <span class="mobile-nav-icon">
          <svg viewBox="0 0 24 24"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></svg>
        </span>
        <span>Config</span>
      </button>
      <button class="mobile-nav-tile" @click=${() => props.onNavigate("logs")}>
        <span class="mobile-nav-icon">
          <svg viewBox="0 0 24 24"><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4" /><path d="M19 17V5a2 2 0 0 0-2-2H4" /><path d="M15 8h-5" /><path d="M15 12h-5" /></svg>
        </span>
        <span>Logs</span>
      </button>
      <button class="mobile-nav-tile" @click=${() => props.onRefresh()}>
        <span class="mobile-nav-icon">
          <svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></svg>
        </span>
        <span>Refresh</span>
      </button>
    </section>
  `;
}

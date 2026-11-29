import { callable, toaster } from '@decky/api';
import { DialogButton, Field, PanelSection, PanelSectionRow, Navigation } from '@decky/ui';
import { useEffect, useRef, useState } from 'react';
import { t } from '@patchhub/ui';
import { updateProgressLabel, updateExecuting, type UpdateExecution } from './app-update-view';

type Update = { state: string; current?: string; tag?: string; notes?: string; published_at?: string; needs_recovery?: boolean;
  error?: string; skipped?: boolean; execution?: UpdateExecution | null };
const status = callable<[], Update>('get_app_update_status');
const restart = callable<[number], Update>('restart_app_update_client');
const recover = callable<[], Update>('recover_app_update');
const FORK_RELEASES = 'https://github.com/Mikaru0Mystic/PatchHub-English/releases';

function useUpdateStatus(initial: Update) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string>();
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try { const next = await status(); if (active) { setValue(next); setError(undefined); } }
      catch (e) { if (active) setError(String(e)); }
      finally { if (active) timer = setTimeout(() => void refresh(), 1000); }
    };
    void refresh();
    return () => { active = false; clearTimeout(timer); };
  }, []);
  return { value, setValue, error };
}

export async function waitForAppUpdate() {
  while (true) {
    const value = await status();
    if (!['preparing', 'applying'].includes(value.execution?.state ?? '')) {
      if (value.needs_recovery) throw new Error(t("应用更新尚需恢复，请在全局设置中恢复更新", "The app update needs recovery. Open Settings to recover the update."));
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

export function startAppUpdateNotifications() {
  // Fork releases use a separate tag from the numeric runtime version.
  // Do not replace this bilingual release with an upstream package automatically.
  return () => {};
}

export function AppUpdatePanel() {
  const { value, setValue, error: statusError } = useUpdateStatus({ state: 'idle' });
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [clientContext, setClientContext] = useState<number>();
  const inFlight = useRef(false);
  const work = async (action: () => Promise<Update>, installing = false) => {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setStarting(installing);
    try {
      const next = await action(); setValue(next);
      if (next.error) throw new Error(next.error);
    } catch (e) { toaster.toast({ title: t("应用更新", "App updates"), body: String(e) }); }
    finally { inFlight.current = false; setBusy(false); setStarting(false); }
  };
  const execution = value.execution;
  const executing = starting || updateExecuting(execution);
  // A new Steam JS context means the previous request must not drive this UI.
  const restarting = execution?.state === 'completed' && execution.restart === 'requested'
    && execution.restart_context === clientContext;
  const restartFailed = execution?.state === 'completed' && execution.restart === 'failed';
  const label = executing ? updateProgressLabel(starting ? { state: 'preparing', percent: 0 } : execution!)
    : restarting ? t("100% · 正在重新加载界面", "100% · Reloading the interface")
    : restartFailed ? t("重新加载界面", "Reload interface")
    : value.needs_recovery ? t("恢复更新", "Recover update")
    : busy ? t("处理中…", "Working…") : t("更新恢复", "Update recovery");
  const detail = () => {
    const error = restartFailed ? t("更新已安装，界面重新加载失败：{0}", "The update was installed, but the interface could not reload: {0}", execution?.restart_error)
      : execution?.state === 'failed' ? t("更新未完成：{0}", "Update incomplete: {0}", execution.error) : statusError;
    if (error) toaster.toast({ title: t("应用更新", "App updates"), body: error });
  };
  const act = () => {
    const context = clientContext!;
    if (executing || restarting || busy) return;
    detail();
    if (restartFailed) void work(() => restart(context), true);
    else if (value.needs_recovery) void work(recover, true);
  };
  return <PanelSection title={t("此分支更新", "Fork updates")}>
    <PanelSectionRow><p>PatchHub {value.current ?? '0.7.4'} · {t("双语版 1", "Bilingual edition 1")}</p>
      <p>{t("请从此分支的发行页面下载完整 ZIP，并通过 Decky 安装。本版本不自动更新插件；补丁来源仍按原设置更新。", "Download future releases from this fork and install the complete ZIP through Decky. Automatic app updates are disabled for this edition. Patch-source updates still work normally.")}</p>
      <DialogButton style={{ width: '100%', minWidth: 0, minHeight: 44 }}
        ref={(button: HTMLDivElement | null) => { if (button) setClientContext(button.ownerDocument.defaultView!.performance.timeOrigin); }}
        onClick={() => Navigation.NavigateToExternalWeb(FORK_RELEASES)}>{t("打开分支发行版 ↗", "Open fork releases ↗")}</DialogButton>
      {statusError && <p role="alert">{t("读取更新恢复状态失败：{0}", "Could not read update recovery status: {0}", statusError)}</p>}
    </PanelSectionRow>
    {(executing || restarting || restartFailed || value.needs_recovery) && <PanelSectionRow>
    <Field label={t("未完成的更新", "Unfinished update")} childrenLayout="inline" spacingBetweenLabelAndChild="none">
      {/* Preserve recovery of an existing transaction without starting a new update. */}
      <DialogButton style={{ width: '100%', minWidth: 0, minHeight: 44, whiteSpace: 'nowrap' }}
        ref={(button: HTMLDivElement | null) => { if (button) setClientContext(button.ownerDocument.defaultView!.performance.timeOrigin); }}
        aria-label={executing || restarting ? label : t("{0}，更新完成后自动重新加载界面", "{0}; the interface will reload when the update finishes", label)}
        aria-disabled={busy || executing || restarting} onClick={act}>
        <span role="status" aria-live="polite">{label}</span>
      </DialogButton>
    </Field>
  </PanelSectionRow>}
  </PanelSection>;
}

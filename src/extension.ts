import * as vscode from 'vscode';
import { SoundPlayer } from './soundPlayer';

const config = () => vscode.workspace.getConfiguration('faaaaaa');

function getConfigValue<T>(key: string, fallback: T): T {
  return config().get<T>(key, fallback);
}

function shouldPlayForDocument(doc: vscode.TextDocument) {
  const langsExcluded = getConfigValue<string[]>('languagesExcluded', []);
  if (langsExcluded.includes(doc.languageId)) return false;
  const excludes = getConfigValue<string[]>('excludeGlobs', []);
  const rel = vscode.workspace.asRelativePath(doc.uri);
  for (const ex of excludes) {
    if (ex && rel.includes(ex.replace('*', ''))) return false;
  }
  return true;
}

function hasErrorsInDocument(uri: vscode.Uri) {
  const diags = vscode.languages.getDiagnostics(uri);
  return diags.some(d => d.severity === vscode.DiagnosticSeverity.Error);
}

function hasWorkspaceErrors() {
  const all = vscode.languages.getDiagnostics();
  return all.some(([_, diags]) => diags.some(d => d.severity === vscode.DiagnosticSeverity.Error));
}

let statusBar: vscode.StatusBarItem | undefined;

async function ensureStatusBar(context: vscode.ExtensionContext) {
  if (statusBar) return statusBar;
  const item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  item.text = '$(megaphone)';
  item.command = 'faaaaaa.configure';

  try {
    const svgUri = vscode.Uri.joinPath(context.extensionUri, 'media', 'faaaaaa.svg');
    const svgData = await vscode.workspace.fs.readFile(svgUri);
    const base64 = Buffer.from(svgData).toString('base64');
    const tooltip = new vscode.MarkdownString();
    tooltip.isTrusted = true;
    tooltip.appendMarkdown(`![faaaaaa](data:image/svg+xml;base64,${base64})\nClick to configure the Faaaaaa sound.`);
    item.tooltip = tooltip;
  } catch {
    item.tooltip = 'Configure faaaaaa sound';
  }

  item.show();
  statusBar = item;
  return item;
}

function schedulePlay(playMap: Map<string, NodeJS.Timeout>, key: string, action: () => void) {
  if (playMap.has(key)) return;
  action();
  const timeout = setTimeout(() => playMap.delete(key), getConfigValue<number>('debounceMs', 500));
  playMap.set(key, timeout);
}

export async function activate(context: vscode.ExtensionContext) {
  console.log('faaaaaa extension activating');
  const player = new SoundPlayer(context.extensionUri);
  const playMap = new Map<string, NodeJS.Timeout>();

  context.subscriptions.push(player);
  const statusBarItem = await ensureStatusBar(context);
  context.subscriptions.push(statusBarItem);
  context.subscriptions.push(vscode.commands.registerCommand('faaaaaa.configure', () => {
    vscode.commands.executeCommand('workbench.action.openSettings', 'faaaaaa');
  }));

  const playSound = (trigger: string) => {
    const audioFile = getConfigValue<string>('soundFile', '');
    const volume = getConfigValue<number>('volume', 90);
    schedulePlay(playMap, trigger, () => player.play(audioFile, volume));
  };

  const saveHandler = vscode.workspace.onDidSaveTextDocument(doc => {
    if (!getConfigValue<boolean>('enabledOnSave', true)) return;
    if (!shouldPlayForDocument(doc)) return;
    if (!hasErrorsInDocument(doc.uri)) return;
    playSound('save');
  });

  const debugHandler = vscode.debug.onDidTerminateDebugSession(() => {
    if (!getConfigValue<boolean>('enabledOnDebug', true)) return;
    if (!hasWorkspaceErrors()) return;
    playSound('debug');
  });

  const manualCmd = vscode.commands.registerCommand('faaaaaa.playSound', () => {
    playSound('manual');
  });

  context.subscriptions.push(saveHandler, debugHandler, manualCmd);
}

export function deactivate() {
  statusBar?.dispose();
  statusBar = undefined;
}

import * as vscode from 'vscode';
import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs';

export class SoundPlayer {
  private panel: vscode.WebviewPanel | undefined;
  private disposables: vscode.Disposable[] = [];

  constructor(private extensionUri: vscode.Uri) {}

  dispose() {
    this.panel?.dispose();
    this.disposables.forEach(d => d.dispose());
  }

  private findNativePlayer(): { cmd: string; args: string[] } | undefined {
    const candidates = ['paplay', 'aplay', 'play', 'mpg123', 'mpv', 'ffplay', 'cvlc', 'vlc', 'afplay'];
    for (const c of candidates) {
      try {
        const which = spawnSync('which', [c], { encoding: 'utf8' });
        if (which.status === 0 && which.stdout && which.stdout.trim().length > 0) {
          const path = which.stdout.trim();
          if (c === 'paplay') return { cmd: path, args: [] };
          if (c === 'aplay') return { cmd: path, args: [] };
          if (c === 'play') return { cmd: path, args: ['-q'] };
          if (c === 'mpg123') return { cmd: path, args: ['-q'] };
          if (c === 'mpv') return { cmd: path, args: ['--no-terminal', '--really-quiet'] };
          if (c === 'ffplay') return { cmd: path, args: ['-nodisp', '-autoexit', '-loglevel', 'quiet'] };
          if (c === 'cvlc' || c === 'vlc') return { cmd: path, args: ['--intf', 'dummy', '--play-and-exit'] };
          if (c === 'afplay') return { cmd: path, args: [] };
        }
      } catch (e) {
        // ignore
      }
    }
    return undefined;
  }

  private resolveFilePath(filePath?: string): string {
    if (filePath && filePath.trim().length > 0) {
      const p = filePath.trim();
      if (fs.existsSync(p)) return p;
      try {
        const uri = vscode.Uri.file(p);
        if (fs.existsSync(uri.fsPath)) return uri.fsPath;
      } catch {}
    }

    const wsRoot = vscode.workspace.workspaceFolders?.[0]?.uri;
    if (wsRoot) {
      const candidate = vscode.Uri.joinPath(wsRoot, 'faaaaaa.mp3').fsPath;
      if (fs.existsSync(candidate)) return candidate;
    }

    return vscode.Uri.joinPath(this.extensionUri, 'media', 'faaaaaa.mp3').fsPath;
  }

  private async ensurePanel() {
    if (this.panel) return this.panel;
    // create but keep focus elsewhere (preserveFocus true)
    this.panel = vscode.window.createWebviewPanel(
      'faaaaaaPlayer',
      'Faaaaaa Player',
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'media'), vscode.workspace.workspaceFolders?.[0]?.uri || this.extensionUri]
      }
    );
    const html = await this.getHtmlForWebview(this.panel.webview);
    this.panel.webview.html = html;
    const listener = this.panel.onDidDispose(() => {
      this.panel = undefined;
      listener.dispose();
    });
    this.disposables.push(listener);
    return this.panel;
  }

  private async showToast(durationMs: number = 1500) {
    try {
      const panel = vscode.window.createWebviewPanel(
        'faaaaaaToast',
        'Faaaaaa',
        { viewColumn: vscode.ViewColumn.Active, preserveFocus: true },
        {
          enableScripts: false,
          retainContextWhenHidden: false,
          localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'media')]
        }
      );

      const imgUri = panel.webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'media', 'faaaaaa.png'));
      panel.webview.html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
        html,body{height:100%;margin:0;background:transparent}
        .toast{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9999;animation:fade ${durationMs}ms ease-in-out;}
        .toast img{height:64px;width:auto;filter:drop-shadow(0 6px 12px rgba(0,0,0,0.35));}
        @keyframes fade{0%{opacity:0;transform:translateX(-50%) translateY(-8px) scale(.98)}10%{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}90%{opacity:1}100%{opacity:0;transform:translateX(-50%) translateY(-8px) scale(.98)}}
      </style></head><body><div class="toast"><img src="${imgUri}" alt="faaaaaa"/></div></body></html>`;

      // Auto-close the panel after duration
      setTimeout(() => {
        try { panel.dispose(); } catch { }
      }, durationMs + 200);
    } catch (e) {
      // ignore any errors showing toast
    }
  }

  async play(filePath?: string, volume: number = 80) {
    const resolved = this.resolveFilePath(filePath);
    // show visual toast when playing
    this.showToast(1400);
    const native = this.findNativePlayer();
    if (native) {
      const args = [...native.args, resolved];
      try {
        const child = spawn(native.cmd, args, { detached: true, stdio: 'ignore' });
        child.unref();
        return;
      } catch (e) {
        // fall through to fallback
      }
    }

    // Fallback: use webview player but auto-close shortly to avoid leaving tabs open
    const panel = await this.ensurePanel();
    const audioUri = vscode.Uri.file(resolved);
    const webviewUri = panel.webview.asWebviewUri(audioUri);
    panel.webview.postMessage({ command: 'play', uri: webviewUri.toString(), volume: Math.max(0, Math.min(100, volume)) });
    // Close the panel after a short delay so it doesn't linger in the editor area
    setTimeout(() => {
      try { panel.dispose(); } catch { }
    }, 2500);
  }

  private async getHtmlForWebview(webview: vscode.Webview) {
    const playerHtml = vscode.Uri.joinPath(this.extensionUri, 'media', 'player.html');
    try {
      const bytes = await vscode.workspace.fs.readFile(playerHtml);
      return Buffer.from(bytes).toString('utf8');
    } catch (e) {
      return `<!doctype html><html><body><script>window.addEventListener('message',e=>{const m=e.data; if(m.command==='play'){ const a=new Audio(m.uri); a.volume=(m.volume||80)/100; a.play().catch(()=>{});}});</script></body></html>`;
    }
  }
}

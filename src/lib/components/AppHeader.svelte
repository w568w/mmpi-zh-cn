<script lang="ts">
  import {
    ClipboardCheck,
    Database,
    Download,
    GitFork,
    WifiOff,
  } from "@lucide/svelte";

  export let online: boolean;
  export let canInstall: boolean;
  export let onInstall: () => void;
</script>

<header class="app-header">
  <a class="brand" href="#/" aria-label="返回测查首页">
    <span class="brand-mark" aria-hidden="true"
      ><ClipboardCheck size={16} /></span
    >
    <strong>MMPI 测查</strong>
  </a>

  <div class="header-actions">
    {#if !online}
      <span class="status-badge"><WifiOff size={16} /> 离线可继续</span>
    {/if}
    {#if canInstall}
      <button
        class="icon-command"
        type="button"
        onclick={onInstall}
        title="安装应用"
      >
        <Download size={19} />
        <span class="desktop-label">安装</span>
      </button>
    {/if}
    <a class="icon-command" href="#/data" title="本地数据管理">
      <Database size={19} />
      <span class="desktop-label">数据</span>
    </a>
    <a
      class="icon-command"
      href="https://github.com/w568w/mmpi-zh-cn"
      target="_blank"
      rel="noreferrer"
      title="GitHub 仓库"
    >
      <GitFork size={19} />
      <span class="desktop-label">GitHub</span>
    </a>
  </div>
</header>

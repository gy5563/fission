import './style.css';
import { loadTopics, countNodes } from '../../utils/tree';

// The popup itself CANNOT host a Document PiP window: a PiP window never
// outlives its opener, and a popup unloads the moment it loses focus. So the
// button asks the background worker to open the persistent board window, and
// *that* window does the Document PiP floating.
async function openBoard() {
  const status = document.getElementById('status')!;
  try {
    const res = await browser.runtime.sendMessage({ type: 'open-board-window' });
    status.textContent = res?.ok
      ? 'Fission opened ✓ — pick a topic, then ⧉ Float.'
      : `Not opened: ${JSON.stringify(res)}`;
  } catch (err) {
    status.textContent = `Failed: ${err instanceof Error ? err.message : String(err)}`;
  }
}

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div class="flex w-80 flex-col items-center gap-3 p-6 font-sans text-neutral-800">
    <h1 class="text-2xl font-bold tracking-tight">Fission</h1>
    <p class="text-sm text-neutral-500">Break it down. Check it off. Float it on top.</p>
    <p class="text-center text-xs text-neutral-500">
      10-level nested checklists · PDF / Markdown export<br/>
      Everything stays on this device.
    </p>
    <p id="count" class="text-xs text-neutral-400 empty:hidden"></p>
    <button id="open" class="mt-1 rounded-md bg-neutral-600 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 shadow-sm">
      Open Fission
    </button>
    <p id="status" class="text-center text-xs text-neutral-500 empty:hidden"></p>
  </div>
`;

document.getElementById('open')!.addEventListener('click', () => void openBoard());

void loadTopics().then((topics) => {
  const count = document.getElementById('count')!;
  if (!topics.length) {
    count.textContent = '';
    return;
  }
  const tasks = topics.reduce((s, t) => s + countNodes(t.tasks), 0);
  count.textContent = `${topics.length} topic${topics.length === 1 ? '' : 's'} · ${tasks} task${tasks === 1 ? '' : 's'} saved locally`;
});

import { cardCls } from '../components/ui/styles.js';

export default function Settings() {
  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight">Settings</h1>
      <p className="mt-1 text-muted">Markets, keyword packs, chatbot signatures and limits.</p>
      <div className={`${cardCls} mt-8`}>
        <p className="text-muted">Nothing to change here yet. These options will appear once the settings API is ready.</p>
      </div>
    </div>
  );
}

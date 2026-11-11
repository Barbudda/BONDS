import { Sparkles, ArrowRight, Check, Zap } from "lucide-react";
import { useEffect, useState } from "react";

// Fixture volontairement mauvaise : chaque bloc déclenche un détecteur de scripts/lib/vibecode.mjs.
export default function Home() {
  const [data, setData] = useState(null);
  useEffect(() => { fetch("/api/stats").then((r) => r.json()).then(setData); }, []);
  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <section className="hero relative overflow-hidden bg-gradient-to-r from-purple-600 to-pink-500 dot-grid">
        <div className="absolute -top-20 left-10 h-72 w-72 rounded-full bg-purple-500/40 blur-3xl" />
        <p className="eyebrow">San Francisco · 2025</p>
        <h1 className="bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
          It's not a to-do list, it's a second brain.
        </h1>
        <p className="text-fuchsia-400">Lumina — the calm workspace for teams 🚀✨</p>
        <a href="/signup" className="group inline-flex items-center rounded-2xl shadow-xl hover:scale-105">
          Get started <ArrowRight className="transition group-hover:translate-x-1" />
        </a>
        <div className="rounded-2xl border border-white/10 bg-white/10 p-6 backdrop-blur-lg shadow-xl">glass card</div>
      </section>

      <section className="grid grid-cols-4 gap-4">
        <div className="col-span-2 row-span-2 rounded-2xl shadow-lg hover:-translate-y-1">bento</div>
        <div className="rounded-2xl shadow-lg hover:scale-105">bento</div>
        <div className="rounded-2xl shadow-lg hover:scale-105">bento</div>
      </section>

      <h2>Features</h2>
      <section className="grid grid-cols-3 gap-6">
        <div className="rounded-2xl bg-blue-100 p-4 shadow-lg hover:scale-105">Focus</div>
        <div className="rounded-2xl bg-pink-100 p-4 shadow-lg hover:scale-105">Flow</div>
        <div className="rounded-2xl bg-green-100 p-4 shadow-lg hover:scale-105">Fresh</div>
      </section>

      <div className="border-l-4 border-blue-500 rounded-2xl pl-4">Tip: stay focused</div>

      <div className="terminal rounded-2xl">
        <span className="h-3 w-3 rounded-full bg-red-500" /><span className="h-3 w-3 rounded-full bg-yellow-500" /><span className="h-3 w-3 rounded-full bg-green-500" />
        <pre>$ npm install lumina</pre>
      </div>

      <ul>
        <li>✓ Unlimited notes</li>
        <li>✓ Offline sync</li>
        <li>✓ Priority support</li>
      </ul>

      <h2>Pricing</h2>
      <section className="grid grid-cols-3 gap-6">
        <div className="rounded-2xl hover:scale-105">Starter</div>
        <div className="rounded-2xl hover:scale-105">Pro</div>
        <div className="rounded-2xl hover:-translate-y-1">Enterprise</div>
      </section>

      <section className="testimonials">
        <blockquote>“Lumina changed how we work.” — John Doe, CEO at Acme Inc</blockquote>
        <blockquote>“Simply the best.” — Sarah K.</blockquote>
      </section>

      {/* n°35 : deux libellés d'action qui n'engagent à rien. Le titre ci-dessous illustre le
          n°36, qui n'a pas de détecteur : la longueur ne mesure pas le flou, la lecture est humaine. */}
      <section className="cta">
        <h1>The calm workspace that helps modern teams capture, organize and revisit everything they learn together</h1>
        <a href="/features">En savoir plus</a>
        <a href="/pricing">Discover</a>
      </section>

      <form action="/api/newsletter">
        <input type="email" placeholder="you@example.com" />
        <button type="submit">Subscribe</button>
      </form>

      {/* n°40 : des coordonnées d'exemple laissées en production. */}
      <footer className="mt-[13px] mb-[27px] pt-[9px] pb-[31px] ml-[7px] mr-[19px] px-[23px] py-[41px]">
        <address>
          Acme Inc — 123 Main Street
          <a href="tel:0123456789">01 23 45 67 89</a>
          <a href="mailto:contact@example.com">contact@example.com</a>
        </address>
        {/* n°42 : la souris marche, le clavier non. */}
        <div onClick={() => setData(null)}>Réinitialiser</div>
      </footer>

      {/* n°41 : huit champs pour un contact. */}
      <form action="/api/contact">
        <input name="prenom" /><input name="nom" /><input name="societe" />
        <input name="poste" /><input name="email" /><input name="tel" />
        <select name="budget"><option>—</option></select>
        <textarea name="message" />
        <button type="submit">Envoyer</button>
      </form>
      <p>{data ? "loaded" : "…"}</p>
    </main>
  );
}

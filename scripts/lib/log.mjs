// Journal minimal, lisible dans un terminal Windows (pas de couleurs ANSI exotiques).
const stamp = () => new Date().toISOString().slice(11, 19);

export const log = {
  info: (...a) => console.log(`[${stamp()}]`, ...a),
  ok: (...a) => console.log(`[${stamp()}] ✔`, ...a),
  warn: (...a) => console.warn(`[${stamp()}] ⚠`, ...a),
  err: (...a) => console.error(`[${stamp()}] ✖`, ...a),
  /** Titre de section. */
  h: (t) => console.log(`\n== ${t} ==`),
};

/** Parse minimal des arguments : `--flag`, `--cle=valeur`, `--cle valeur`, positionnels. */
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=", 2);
      if (v !== undefined) out[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith("--")) out[k] = argv[++i];
      else out[k] = true;
    } else out._.push(a);
  }
  return out;
}

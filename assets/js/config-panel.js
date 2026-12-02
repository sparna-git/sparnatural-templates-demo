/*
  "Changer de configuration" panel: reloads the same <spar-natural> with an uploaded SHACL and another data source.
  Same element, so the main.js listeners (submit, history, share) keep working.
  Facets are left to the "Faceted browsing" switch of the page.
*/
document.addEventListener("DOMContentLoaded", () => {
  const sparnatural = document.querySelector("spar-natural");
  const form = document.getElementById("config-form");
  const field = (id) => document.getElementById(id);

  // the two inputs of the data block, picked by the radios "data-mode"
  const blocks = {
    data: { file: "cfg-data-file", url: "cfg-data-url" },
  };
  const modeOf = (block) =>
    form.querySelector(`input[name="${block}-mode"]:checked`).value;
  // input of the checked radio
  const activeInput = (block) => field(blocks[block][modeOf(block)]);
  // its value: the chosen File, or the URL text
  const valueOf = (block) =>
    modeOf(block) === "file"
      ? activeInput(block).files[0]
      : activeInput(block).value.trim();

  // the input of the checked radio is usable, the other one is greyed out
  const syncModes = () => {
    for (const [block, ids] of Object.entries(blocks)) {
      field(ids.file).disabled = modeOf(block) !== "file";
      field(ids.url).disabled = modeOf(block) !== "url";
    }
  };

  // red border (Bootstrap is-invalid) on a required field left empty
  const markInvalid = (el, invalid) =>
    el.classList.toggle("is-invalid", invalid);
  const clearInvalid = () =>
    form
      .querySelectorAll(".is-invalid")
      .forEach((el) => markInvalid(el, false));

  // Firefox refills the fields on F5 (files included): start again from the page config
  form.reset();
  field("cfg-data-url").value = sparnatural.getAttribute("endpoint");
  field("cfg-type").value = sparnatural.getAttribute("typePredicate") || "";
  syncModes();

  // other radio checked: swap the greyed input
  form.addEventListener("change", (event) => {
    if (event.target.type !== "radio") return;
    syncModes();
    clearInvalid();
  });

  // typing or choosing a file removes the red border
  form.addEventListener("input", (event) => markInvalid(event.target, false));

  // "Vider": the browser resets the fields after this event, sync once it is done
  form.addEventListener("reset", () =>
    setTimeout(() => {
      clearInvalid();
      syncModes();
    }),
  );

  // uploaded .rete: kept to reuse its URL, the graph already loaded is not read again
  let reteFile;
  let reteBlobUrl;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    // required: the SHACL file, and the input of the checked data radio
    const shaclFile = field("cfg-shacl-file").files[0];
    const data = valueOf("data");
    markInvalid(field("cfg-shacl-file"), !shaclFile);
    markInvalid(activeInput("data"), !data);
    if (!shaclFile || !data) return;

    // uploaded SHACL: its Turtle goes inline in src
    const src = await shaclFile.text();

    // uploaded .rete: local URL, the "#local.rete" end makes rdf-shacl-commons pick the Rete handler
    let endpoint = data;
    if (data instanceof File) {
      if (data !== reteFile) {
        if (reteBlobUrl) URL.revokeObjectURL(reteBlobUrl);
        reteFile = data;
        reteBlobUrl = URL.createObjectURL(data);
      }
      endpoint = reteBlobUrl + "#local.rete";
    }

    // not observed by Sparnatural: set it first, the reload below reads it
    const typePredicate = field("cfg-type").value.trim();
    if (typePredicate) sparnatural.setAttribute("typePredicate", typePredicate);
    else sparnatural.removeAttribute("typePredicate");

    // an observed attribute that changes reloads Sparnatural by itself
    let reloaded = false;
    const set = (name, value) => {
      if (sparnatural.getAttribute(name) !== value) {
        sparnatural.setAttribute(name, value);
        reloaded = true;
      }
    };
    set("endpoint", endpoint);
    // src last, so the final reload has all the new values
    set("src", src);

    // only typePredicate changed: nothing reloaded yet
    if (!reloaded) sparnatural.display();
    console.log("[config] Sparnatural reloaded", { endpoint, typePredicate });

    // done: fold the panel, Sparnatural takes the space back
    bootstrap.Collapse.getOrCreateInstance(field("config-panel"), {
      toggle: false,
    }).hide();
  });
});

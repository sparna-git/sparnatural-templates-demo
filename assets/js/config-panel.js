// "Changer de configuration" panel: reloads <spar-natural> with an uploaded SHACL and a data source.
document.addEventListener("DOMContentLoaded", () => {
  const sparnatural = document.querySelector("spar-natural");
  const form = document.getElementById("config-form");
  const shaclInput = document.getElementById("cfg-shacl-file");
  const fileInput = document.getElementById("cfg-data-file");
  const urlInput = document.getElementById("cfg-data-url");

  const isFileMode = () =>
    form.querySelector('input[name="data-mode"]:checked').value === "file";

  // greys out the input of the unchecked radio
  const syncModes = () => {
    fileInput.disabled = !isFileMode();
    urlInput.disabled = isFileMode();
  };

  // Bootstrap red border on empty required fields
  const markInvalid = (el, invalid) =>
    el.classList.toggle("is-invalid", invalid);
  const clearInvalid = () =>
    form
      .querySelectorAll(".is-invalid")
      .forEach((el) => markInvalid(el, false));

  // Firefox restores field values on reload: reset, then fill from the attributes
  form.reset();
  urlInput.value = sparnatural.getAttribute("endpoint");
  syncModes();

  form.addEventListener("change", (event) => {
    if (event.target.type !== "radio") return;
    syncModes();
    clearInvalid();
  });

  form.addEventListener("input", (event) => markInvalid(event.target, false));

  // fields are reset after the "reset" event, so sync on the next tick
  form.addEventListener("reset", () =>
    setTimeout(() => {
      clearInvalid();
      syncModes();
    }),
  );

  // blob URL of the last uploaded .rete, reused if the same file is submitted again
  let reteFile;
  let reteBlobUrl;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const shaclFile = shaclInput.files[0];
    const fileMode = isFileMode();
    const dataInput = fileMode ? fileInput : urlInput;
    const data = fileMode ? fileInput.files[0] : urlInput.value.trim();
    markInvalid(shaclInput, !shaclFile);
    markInvalid(dataInput, !data);
    if (!shaclFile || !data) return;

    // SHACL Turtle passed inline in src
    const src = await shaclFile.text();

    // "#local.rete" suffix makes rdf-shacl-commons use the Rete handler
    let endpoint = data;
    if (data instanceof File) {
      if (data !== reteFile) {
        if (reteBlobUrl) URL.revokeObjectURL(reteBlobUrl);
        reteFile = data;
        reteBlobUrl = URL.createObjectURL(data);
      }
      endpoint = reteBlobUrl + "#local.rete";
    }

    // changing an observed attribute reloads Sparnatural
    let reloaded = false;
    const set = (name, value) => {
      if (sparnatural.getAttribute(name) !== value) {
        sparnatural.setAttribute(name, value);
        reloaded = true;
      }
    };
    set("endpoint", endpoint);
    set("src", src);

    // same SHACL and endpoint: reload anyway
    if (!reloaded) sparnatural.display();

    bootstrap.Collapse.getOrCreateInstance(
      document.getElementById("config-panel"),
      { toggle: false },
    ).hide();
  });
});

(() => {
  function wrap(f, before = [], after = []) {

    if(!f) {
      console.warn('Attempting to wrap a non-existent function, the proxy will still be created.')
    }

    return function (...args) {
        for (const func of before)
            func.apply(this, args);

        const result = f?.apply(this, args);

        for (const func of after)
            func.apply(this, args);

        return result;
    };
  }

  const modURL = document.currentScript.src;
  const reloadURL = new URL('/reload.png', modURL).href;

  const appleGifURL = new URL("./apple.gif", modURL).href;

  var appleImage = new Image();
  
  var appleCanvas = document.createElement("canvas");
  var appleCtx = appleCanvas.getContext("2d", {
      willReadFrequently: true
  });

  var appleFrames = [];
  var appleReady = false;

  async function loadAppleGif() {
    try {
        // Import the GIF decoder
        const { parseGIF, decompressFrames } =
            await import("https://esm.sh/gifuct-js");

        // Download and decode the GIF
        const response = await fetch(appleGifURL);
        if (!response.ok) {
            throw new Error("GIF download failed: " + response.status);
        }

        const buffer = await response.arrayBuffer();
        const gif = parseGIF(buffer);
        const frames = decompressFrames(gif, true);

        const width = gif.lsd.width;
        const height = gif.lsd.height;

        appleCanvas.width = width;
        appleCanvas.height = height;

        // Start with a transparent canvas
        appleCtx.clearRect(0, 0, width, height);

        let previousFrame = null;
        let previousRestore = null;

        // Temporary canvas for drawing transparent patches
        const tempCanvas = document.createElement("canvas");
        const tempCtx = tempCanvas.getContext("2d");

        for (const frame of frames) {

            // Apply the previous frame's disposal method
            if (previousFrame) {

                if (previousFrame.disposalType === 2) {
                    const d = previousFrame.dims;

                    appleCtx.clearRect(
                        d.left,
                        d.top,
                        d.width,
                        d.height
                    );

                } else if (
                    previousFrame.disposalType === 3 &&
                    previousRestore
                ) {
                    appleCtx.putImageData(previousRestore, 0, 0);
                }
            }

            // Save canvas state before drawing if disposal is 3
            const restoreBefore = frame.disposalType === 3
                ? appleCtx.getImageData(0, 0, width, height)
                : null;

            // Create the frame patch
            const patch = new ImageData(
                new Uint8ClampedArray(frame.patch),
                frame.dims.width,
                frame.dims.height
            );

            // Draw patch onto temporary canvas
            tempCanvas.width = frame.dims.width;
            tempCanvas.height = frame.dims.height;

            tempCtx.putImageData(patch, 0, 0);

            // Composite patch over the existing canvas.
            // drawImage preserves existing pixels where patch is transparent.
            appleCtx.drawImage(
                tempCanvas,
                frame.dims.left,
                frame.dims.top
            );

            // Store the complete composited frame
            appleFrames.push(
                appleCtx.getImageData(0, 0, width, height)
            );

            previousFrame = frame;
            previousRestore = restoreBefore;
        }

        appleReady = true;

        console.log("Decoded GIF frames:", appleFrames.length);

    } catch (error) {
        console.error("GIF decoding failed:", error);
    }
  }

  loadAppleGif();

  appleImage.crossOrigin = "anonymous";
  appleImage.src = appleGifURL;

  function getBrightness(brightness, count) {
    if (count === 0) return 0;
    return Math.max(0, Math.min(1, brightness / (count * 255)));
  }

  function createApplePreview() {
      let preview = document.getElementById("applePreview");
      if (preview) return preview;

      preview = document.createElement("div");
      preview.id = "applePreview";

      preview.style.cssText = `
          position: fixed;
          bottom: 15px;
          right: 15px;
          z-index: 999999;
          background: #222;
          border: 1px solid #777;
          border-radius: 5px;
          padding: 6px;
          width: 164px;
          color: white;
          font: 11px monospace;
          pointer-events: none;
      `;

      preview.innerHTML = `
          <canvas id="applePreviewCanvas"
              style="width: 150px; height: 150px; image-rendering: pixelated;">
          </canvas>
          <div id="applePreviewLabel" style="margin-top: 4px;">
              Waiting for GIF...
          </div>
      `;

      document.body.appendChild(preview);
      return preview;
  }

  function updateApplePreview(frameIndex) {
      const preview = createApplePreview();

      const previewCanvas = document.getElementById(
          "applePreviewCanvas"
      );

      if (
          previewCanvas.width !== appleCanvas.width ||
          previewCanvas.height !== appleCanvas.height
      ) {
          previewCanvas.width = appleCanvas.width;
          previewCanvas.height = appleCanvas.height;
      }

      const previewCtx = previewCanvas.getContext("2d");

      previewCtx.clearRect(
          0, 0, previewCanvas.width, previewCanvas.height
      );

      previewCtx.drawImage(appleCanvas, 0, 0);

      document.getElementById("applePreviewLabel").textContent =
          `Frame: ${frameIndex + 1} / ${appleFrames.length}`;
  }

  
  function applyAppleFrame() {
      if (!appleReady || !G.currentMap) return;

      const frameIndex = G.appleFrame % appleFrames.length;

      // Display the exact decoded frame selected by G.appleFrame
      appleCtx.putImageData(appleFrames[frameIndex], 0, 0);

      updateApplePreview(frameIndex);

      const pixels = appleCtx.getImageData(
          0, 0,
          appleCanvas.width,
          appleCanvas.height
      ).data;

      const w = appleCanvas.width;
      const h = appleCanvas.height;

      for (let x = 0; x < G.currentMap.w; x++) {
          for (let y = 0; y < G.currentMap.h; y++) {
              const x1 = Math.floor(x * w / G.currentMap.w);
              const x2 = Math.floor((x + 1) * w / G.currentMap.w);
              const y1 = Math.floor(y * h / G.currentMap.h);
              const y2 = Math.floor((y + 1) * h / G.currentMap.h);

              let brightness = 0;
              let count = 0;

              for (let py = y1; py < y2; py++) {
                  for (let px = x1; px < x2; px++) {
                      const i = (py * w + px) * 4;

                      brightness +=
                          pixels[i] * 0.299 +
                          pixels[i + 1] * 0.587 +
                          pixels[i + 2] * 0.114;

                      count++;
                  }
              }

              G.currentMap.tiles[x][y].explored = getBrightness(brightness, count);
          }
      }

      console.log("Applied GIF frame:", frameIndex);

      G.updateMapForOwners(G.currentMap);
      G.updateMapDisplay();
  }


  console.warn(
      '%c⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠\n' +
      '%cThis mod wraps event callbacks, which means it is compatible with mods that replace event callbacks as long as it is loaded after them.\n\n' +
      'Preferably load this mod after other mods.\n' +
      'The loading order of mods that wrap event callbacks does not matter.\n' +
      '%c⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠⚠\n',
      'color: #c45a00; font-size: 22px; font-weight: bold;',
      'color: #2456a6; font-size: 14px; font-weight: bold;',
      'color: #c45a00; font-size: 22px; font-weight: bold;'
  );

  console.warn(
      '%c!!!!!!!!!!!!!!!!!!!!!!\n' +
      '%cThis mod intrusively replaces G.resizeMapDisplay()\n' + //Have to do this sadly
      '%c!!!!!!!!!!!!!!!!!!!!!!\n',
      'color: #ff0000; font-size: 22px; font-weight: bold;',
      'color: #ffae00; font-size: 14px; font-weight: bold;',
      'color: #ff0000; font-size: 22px; font-weight: bold;'
  );

  const originalMap = []

  function saveMapExploration() {

    for (var x = 0; x < G.currentMap.w; x++) {
        originalMap[x] = [];

        for (var y = 0; y < G.currentMap.h; y++) {
            originalMap[x][y] = {
                owner: G.currentMap.tiles[x][y].owner,
                explored: G.currentMap.tiles[x][y].explored
            };
        }
    }
  }

  function loadMapExploration(explored) {
      console.log(explored);
      if (!explored || explored.length === 0) return;

      for (var x = 0; x < G.currentMap.w; x++) {
          for (var y = 0; y < G.currentMap.h; y++) {
              if (explored[x] && explored[x][y]) {
                  G.currentMap.tiles[x][y].owner = explored[x][y].owner;
                  G.currentMap.tiles[x][y].explored = explored[x][y].explored;
              }
          }
      }

      G.updateMapForOwners(G.currentMap);
      G.updateMapDisplay();

      console.warn("Map exploration state restored.");
  }

  function createAppleBar() {

    const originalBar = document.querySelector('#mapHeader .ifDebug');

    const appleBar = document.createElement('div');
    appleBar.id = 'appleBar';

    appleBar.innerHTML = '<div class="divider"></div>' +
    G.writeSettingButton({
        id: 'appleToggle',
        name: 'appling',
        text: '<div class="image" style="width:9px;background:url(img/playButtons.png) -11px 0px;"></div>',
        tooltip: '<div class="barred">Resume/Pause Bad Apple</div> Resumes/Pauses Bad Apple being played in the map display.'
    }) + 
    G.button({
      id: 'appleReset',
      text: `<div class="image" style="width:9px;height:9px;background:url('${reloadURL}') center center / contain no-repeat;"></div>`,
      tooltip: '<div class="barred">Reset</div> Reset the map to the normal state.',
      onclick: function () {
        G.appleFrame = 0;
        loadMapExploration(originalMap);
      }
    });
    
    originalBar.insertAdjacentElement('afterend', appleBar);
    G.addCallbacks();

  }

  G.AddData({
    name: "Map Apple",
    author: "painekillers",
    desc: "Play bad apple with the map!",
    engineVersion: 1,
    func: function () {

      G.appleFrame = 0;

      const appleSetting = {
        name: "appling",
        type: "toggle",
        def: 1,
        onChange: function () {
          const button = l("appleToggle");
          if (!button) return;
          button.innerHTML = '<div class="image" style="width:9px;background:url(img/playButtons.png) 0px 0px;"></div>';
        }
      }

      G.settings.push(appleSetting);

      G.settingsByName["appling"] = appleSetting;
      
      createAppleBar();

      G.resizeMapDisplay=function() {
        //var w=Math.max(128,G.w*0.2);
        var w=Math.max(128,l('sections').offsetWidth);
        var h=l('mapSection').offsetHeight-10;
        if (l('mapHeader')) h-=l('mapHeader').offsetHeight;
        w=Math.floor(Math.max(16,w));
        h=Math.floor(Math.max(16,h));
        l('cornerMap').style.width=(w)+'px';
        l('cornerMap').style.height=(h)+'px';
        
        if (l('landBox')) l('landBox').style.marginRight=(w+4)+'px';
        l('mapBreakdown').style.marginRight=(w+4+21)+'px';
        
        G.mapW=w;
        G.mapH=h;
        
        if (G.currentMap)
        {
          var ts=16;//tile size
          var map=G.currentMap;
          l('mapSurface').style.left=(-G.mapW/2)+'px';
          l('mapSurface').style.top=(-G.mapH/2)+'px';
          l('mapSurface').style.width=(map.w*ts+G.mapW)+'px';
          l('mapSurface').style.height=(map.h*ts+G.mapH)+'px';
        }
      }

      l('landDiv').style.display = "none";

      G.funcs['game loaded'] = wrap(G.funcs['game loaded'], [saveMapExploration]);

      G.funcs['new day'] = wrap(G.funcs['new day'], [], [function doApple() {

        if (G.settingsByName["appling"].value) {

          if (G.appleFrame === 0) {
            saveMapExploration();
          }

          applyAppleFrame();

          G.appleFrame++;

        }

      }]);
    }
  })
})();

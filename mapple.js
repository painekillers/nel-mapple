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
  var appleReady = false;

  appleImage.onload = function () {
      appleCanvas.width = appleImage.naturalWidth;
      appleCanvas.height = appleImage.naturalHeight;
      appleReady = true;
      console.log("Apple GIF loaded!");
  };

  appleImage.onerror = function () {
      console.error("Failed to load:", appleGifURL);
  };

  appleImage.crossOrigin = "anonymous";
  appleImage.src = appleGifURL;

  function getBrightness(brightness, count) {
    return Math.max(0, Math.min(1, brightness - 0.01 / (count * 255)));
  }

  function applyAppleFrame() {
    console.log("applyAppleFrame called");
    console.log("appleReady:", appleReady);
    console.log("currentMap:", G.currentMap);
    if (!appleReady || !G.currentMap) return;

    console.log("Applying Apple frame", G.appleFrame);
    console.log("Map dimensions:", G.currentMap.w, G.currentMap.h);
    console.log("GIF ready:", appleReady);

    var map = G.currentMap;

    var w = appleImage.naturalWidth;
    var h = appleImage.naturalHeight;

    if (appleCanvas.width !== w || appleCanvas.height !== h) {
        appleCanvas.width = w;
        appleCanvas.height = h;
    }

    appleCtx.clearRect(0, 0, w, h);
    appleCtx.drawImage(appleImage, 0, 0);

    var pixels = appleCtx.getImageData(0, 0, w, h).data;

    for (var x = 0; x < map.w; x++) {
        for (var y = 0; y < map.h; y++) {
            var x1 = Math.floor(x * w / map.w);
            var x2 = Math.floor((x + 1) * w / map.w);
            var y1 = Math.floor(y * h / map.h);
            var y2 = Math.floor((y + 1) * h / map.h);

            var brightness = 0;
            var count = 0;

            for (var py = y1; py < y2; py++) {
                for (var px = x1; px < x2; px++) {
                    var i = (py * w + px) * 4;

                    brightness += pixels[i] * 0.299
                                + pixels[i + 1] * 0.587
                                + pixels[i + 2] * 0.114;

                    count++;
                }
            }
          
            map.tiles[x][y].explored = 
              getBrightness(brightness, count)
        }
    }

    G.updateMapForOwners(map);
    G.updateMapDisplay();

    console.log(
      "Sample tile values:",
      G.currentMap.tiles[0][0].explored,
      G.currentMap.tiles[1][0].explored,
      G.currentMap.tiles[2][0].explored
    );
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

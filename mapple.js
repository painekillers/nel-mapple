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
    var explored = [];

    for (var x = 0; x < map.w; x++) {
        explored[x] = [];

        for (var y = 0; y < map.h; y++) {
            explored[x][y] = map.tiles[x][y].explored ? 1 : 0;
        }
    }

    return explored;
  }

  function loadMapExploration(explored) {
      if (!explored || explored.length === 0) return;

      for (var x = 0; x < map.w; x++) {
          for (var y = 0; y < map.h; y++) {
              if (explored[x] && explored[x][y]) {
                  map.tiles[x][y].owner = 1;
                  map.tiles[x][y].explored = 1;
              }
          }
      }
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
        def: 0,
        onChange: function () {
          const button = l("appleToggle");
          if (!button) return;
          button.innerHTML = '<div class="image" style="width:9px;background:url(img/playButtons.png) 0px 0px;"></div>';
        }
      }

      G.settings.push(appleSetting);

      G.settingsByName["appling"] = appleSetting;
      
      createAppleBar();

      G.funcs['new day'] = wrap(G.funcs['new day'], [], [function doApple() {

        if (G.settingsByName["appling"].value) {
          G.appleFrame++;
        }

      }]);
    }
  })
})();
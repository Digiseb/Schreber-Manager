/*!
 * Parzellen-Profi – Sprachen und Textbausteine (Englisch als Grundsprache)
 * Copyright (c) 2026 Parzellen-Profi Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
(function (root) {
  'use strict';

  var LANGUAGES = [
    { code: 'en', name: 'English', dir: 'ltr' },
    { code: 'de', name: 'Deutsch', dir: 'ltr' },
    { code: 'fr', name: 'Français', dir: 'ltr' },
    { code: 'es', name: 'Español', dir: 'ltr' },
    { code: 'it', name: 'Italiano', dir: 'ltr' },
    { code: 'pl', name: 'Polski', dir: 'ltr' },
    { code: 'tr', name: 'Türkçe', dir: 'ltr' },
    { code: 'ru', name: 'Русский', dir: 'ltr' },
    { code: 'ja', name: '日本語', dir: 'ltr' },
    { code: 'ar', name: 'العربية', dir: 'rtl' }
  ];

  var EN = {
    'app.title': 'Parzellen-Profi',
    'app.kicker': 'Allotment garden simulation',
    'app.copyright': '© 2026 Parzellen-Profi Contributors',
    'app.license': 'Free software under GPL-3.0-only',
    'app.version': 'Version {version}',
    'nav.help': 'Manual',
    'nav.saves': 'Saves',
    'nav.language': 'Language',
    'a11y.skip': 'Skip to main content',
    'a11y.langChanged': 'Language set to {language}.',
    'start.lead': 'You take over a neglected allotment plot and turn it into a thriving garden in one season. You grow fruit and vegetables, follow the club rules and present your plot to the board at the annual garden competition.',
    'start.goal': 'Each week you decide what to sow, build and improve. Weather, water, shade and crop rotation affect your harvest. After week 52 the board awards up to 100 points.',
    'start.start': 'Start game',
    'start.continue': 'Continue last game',
    'start.manual': 'Manual',
    'start.language': 'Language',
    'start.factsTitle': 'What to expect',
    'start.fact1': 'A 384 m² plot in a 24 × 16 grid, with a lodge of at most 24 m² under section 3 of the German Allotment Gardens Act (BKleingG).',
    'start.fact2': 'Six weather types, four seasons and realistic sowing and harvest windows for 15 crops.',
    'start.fact3': 'Seven growing methods, from direct sowing and seedlings to mixed culture, mulching and green manure.',
    'start.fact4': 'Tap water or rainwater: with a rain supply you must collect enough water in barrels and tanks.',
    'setup.title': 'Create a new plot',
    'setup.lead': 'Choose the water supply and the lodge. Then place the lodge on a free field; it stays there for the season.',
    'setup.supplyLegend': 'Water supply',
    'setup.supplyTap': 'Tap water connection',
    'setup.supplyTapHint': 'One-off basic fee {fee}. Each litre used costs {price}. No storage needed.',
    'setup.supplyRain': 'Rainwater only',
    'setup.supplyRainHint': 'No connection. You collect rain on the lodge roof and need barrels or tanks. Without water, plants stop growing.',
    'setup.lodgeLegend': 'Lodge',
    'setup.lodgeSelect': 'Lodge type',
    'setup.lodge.small': 'Small lodge (4 × 2 fields, 8 m²)',
    'setup.lodge.medium': 'Medium lodge (4 × 4 fields, 16 m²)',
    'setup.lodge.large': 'Large lodge (6 × 4 fields, 24 m²)',
    'setup.rotate': 'Rotate lodge',
    'setup.orientation': 'Alignment: {width} × {height} fields, {area} m²',
    'setup.quietLegend': 'Noise rules',
    'setup.quietLabel': 'Respect midday quiet hours (noisy work in the morning only)',
    'setup.quietHint': 'If unchecked, noisy work costs 20 % less but counts as a violation of the midday quiet rule (13–15 h).',
    'setup.placeLegend': 'Place lodge',
    'setup.placeHint': 'Tap a field. The lodge covers the fields to the right and below in reading direction. You can rotate it first.',
    'setup.validPlace': 'Lodge placed: {area} m². It cannot be moved later.',
    'setup.invalidPlace': 'The lodge does not fit there. Choose another field.',
    'setup.errorNotPlaced': 'Place the lodge first.',
    'setup.start': 'Take over plot',
    'setup.back': 'Back',
    'game.title': 'Your plot',
    'hud.label': 'Game status',
    'field.heading': 'Selected field',
    'turn.label': 'Round and week controls',
    'hud.season': 'Season',
    'hud.weather': 'Weather',
    'hud.budget': 'Budget',
    'hud.water': 'Water',
    'hud.score': 'Competition',
    'hud.rules': 'Club rules',
    'hud.week': 'Week {week} of {max}',
    'hud.tempRain': '{temp} °C · {rain} mm rain',
    'hud.tapDetail': 'Connection · {liters} L used',
    'hud.rainDetail': '{stored} of {capacity} L stored',
    'hud.scoreDetail': '{score} of 100 points',
    'hud.rulesOk': 'All checks passed',
    'hud.rulesIssues': { one: '{count} open issue', other: '{count} open issues' },
    'season.spring': 'Spring',
    'season.summer': 'Summer',
    'season.autumn': 'Autumn',
    'season.winter': 'Winter',
    'weather.sunny': 'Sunny',
    'weather.cloudy': 'Cloudy',
    'weather.rain': 'Rain',
    'weather.heat': 'Heatwave',
    'weather.storm': 'Storm',
    'weather.dry': 'Dry spell',
    'garden.heading': 'Garden plan',
    'garden.aria': 'Garden grid with 24 columns and 16 rows',
    'garden.summary': 'Beds: {beds} · planted: {planted} · trees: {trees} · shaded fields: {shaded} · ready to harvest: {ready}',
    'garden.legendTitle': 'Legend',
    'garden.legendShade': 'Hatching: shade from lodge or tree',
    'garden.legendReady': '✓ ready to harvest',
    'garden.legendThirsty': '! water shortage',
    'garden.legendHalf': 'Part of the garden',
    'garden.view.af': 'Fields A–F',
    'garden.view.gl': 'Fields G–L',
    'garden.view.mr': 'Fields M–R',
    'garden.view.sx': 'Fields S–X',
    'garden.sun.none': 'full sun',
    'garden.sun.some': 'partial shade',
    'garden.sun.heavy': 'shade',
    'garden.sun.night': 'night',
    'sun.heading': 'Course of the day',
    'sun.day': 'Day {day} of {days}',
    'sun.track': 'Sun position at {time}: {phase}. Sunrise at {rise}, sunset at {set}.',
    'sun.times': 'Sunrise {rise} · Sunset {set}',
    'sun.phase.night': 'Night',
    'sun.phase.sunrise': 'Sunrise',
    'sun.phase.morning': 'Morning light',
    'sun.phase.midday': 'Midday sun',
    'sun.phase.afternoon': 'Afternoon sun',
    'sun.phase.sunset': 'Sunset',
    'sun.speedLabel': 'Speed',
    'sun.pause': 'Pause',
    'sun.speedOption': '{speed}×',
    'sun.speedAria': 'Speed {speed} times',
    'sun.runningHint': 'Round runs at {speed}×: one day lasts {seconds} seconds.',
    'sun.pausedHint': 'Round paused at {time}. Choose a speed to continue.',
    'sun.closedHint': 'Round finished at 24:00. Start the next round.',
    'sun.dayEnded': 'Day {day} of {days} finished at 24:00. Start the next round.',
    'sun.roundStarted': 'Day {day} of {days} started.',
    'cell.emptyGrass': 'Field {cell}: grass, {sun}.',
    'cell.lodge': 'Field {cell}: lodge, {area} m², {sun}.',
    'cell.emptyBed': 'Field {cell}: empty {bedType}, {sun}. Soil fertility {fertility} of 5.',
    'cell.growing': 'Field {cell}: {crop}, {method}, growth {progress} %, health {health} %, {sun}.',
    'cell.ready': 'Field {cell}: {crop}, ready to harvest, health {health} %, {sun}.',
    'cell.greenManure': 'Field {cell}: green manure, growth {progress} %, {sun}.',
    'cell.greenManureReady': 'Field {cell}: green manure, ready to dig in, {sun}.',
    'cell.tree': 'Field {cell}: {structure}, {sun}.',
    'cell.treeReady': 'Field {cell}: {structure}, ready to harvest, {sun}.',
    'cell.structure': 'Field {cell}: {structure}, {sun}.',
    'bed.flat': 'flat bed',
    'bed.raised': 'raised bed',
    'info.empty': 'Choose a field in the garden plan to see its details and actions.',
    'info.grass': 'Free field. Build a bed or a structure here.',
    'info.fertility': 'Soil fertility: {fertility} of 5',
    'info.progress': 'Growth: {progress} %',
    'info.ready': 'Ready to harvest.',
    'info.health': 'Health: {health} %',
    'info.method': 'Growing method: {method}. {description}',
    'info.raised': 'Raised bed: faster growth, 20 % more water, 12 % more yield.',
    'info.sun': 'Sun: {sun}. Sun-loving crops lose yield in shade.',
    'info.waterNeed': 'Water need this week: about {liters} L',
    'info.area': 'Area: {area} m²',
    'info.lodge': 'Lodge: {kind}, {area} m². Section 3 BKleingG allows at most 24 m² and no permanent living.',
    'info.hedgeTall': 'Hedge 1.8 m high. Only 1.2 m is allowed. The board counts this as a violation.',
    'info.hedgeLow': 'Hedge 1.2 m high. The height rule is met.',
    'info.treeHarvest': 'Fruit harvest from week {from} to week {to}.',
    'info.treeHarvested': 'Harvested for this year.',
    'info.treeShade': 'Casts shade to the north-east. Sun-loving crops below it grow worse.',
    'info.compostBin': 'Compost store: {amount} units (maximum 10). One unit is added each week while there is room.',
    'info.waterStore': 'Water store: {stored} of {capacity} L. Rain is collected on the lodge roof.',
    'info.structureRain': 'Rain store: {capacity} L.',
    'info.beauty': 'Design value: {points} points.',
    'info.rotationWarning': 'Crop rotation: {family} grew here last.',
    'info.greenManure': 'Green manure for 8 weeks. Digging it in raises soil fertility by 2.',
    'info.lodgeKind.small': 'small',
    'info.lodgeKind.medium': 'medium',
    'info.lodgeKind.large': 'large',
    'crop.radish': 'Radish',
    'crop.lettuce': 'Lettuce',
    'crop.spinach': 'Spinach',
    'crop.carrot': 'Carrot',
    'crop.potato': 'Potato',
    'crop.tomato': 'Tomato',
    'crop.cucumber': 'Cucumber',
    'crop.zucchini': 'Zucchini',
    'crop.bush_bean': 'Bush bean',
    'crop.pea': 'Pea',
    'crop.onion': 'Onion',
    'crop.kohlrabi': 'Kohlrabi',
    'crop.pumpkin': 'Pumpkin',
    'crop.herbs': 'Herbs',
    'crop.marigold': 'Marigold',
    'crop.option': '{crop} · {family} · {weeks} weeks · {water} L per week',
    'family.root': 'root crops',
    'family.leafy': 'leafy greens',
    'family.brassica': 'cabbage family',
    'family.fruiting': 'fruiting crops',
    'family.legume': 'legumes',
    'family.herb': 'herbs',
    'family.flower': 'flowers',
    'family.green_manure': 'green manure',
    'method.direct': 'Direct sowing',
    'method.seedling': 'Seedlings',
    'method.rows': 'Row sowing',
    'method.mixed': 'Mixed culture',
    'method.mulch': 'Mulching',
    'method.squarefoot': 'Square-foot bed',
    'method.green_manure': 'Green manure',
    'method.desc.direct': 'Seed straight into the bed. Cheap, only for crops that allow direct sowing.',
    'method.desc.seedling': 'Plant young seedlings. 15 % more yield, a little faster, more expensive.',
    'method.desc.rows': 'Sow in rows. 8 % more yield, a little faster.',
    'method.desc.mixed': 'Needs a neighbouring bed with another crop family. 15 % more yield, 10 % less water, protects against slugs.',
    'method.desc.mulch': 'Cover the soil. 35 % less water, 5 % more yield.',
    'method.desc.squarefoot': 'Dense planting. 25 % more yield, 20 % more water.',
    'method.desc.green_manure': 'Soil cure for 8 weeks. Then dig it in for +2 soil fertility.',
    'structure.tree_apple': 'Apple tree',
    'structure.tree_pear': 'Pear tree',
    'structure.tree_shade': 'Shade tree (linden)',
    'structure.hedge_low': 'Hedge, 1.2 m',
    'structure.hedge_tall': 'Hedge, 1.8 m (violation)',
    'structure.bench': 'Bench',
    'structure.flowerbed': 'Flower bed',
    'structure.compost': 'Compost place',
    'structure.pond': 'Pond',
    'structure.rain_barrel': 'Rain barrel, 300 L',
    'structure.water_tank': 'Water tank, 1000 L',
    'structure.desc.tree_apple': 'Fruit in weeks 38–44, casts shade, design +4.',
    'structure.desc.tree_pear': 'Fruit in weeks 37–43, casts shade, design +4.',
    'structure.desc.tree_shade': 'No fruit, plenty of shade, design +4.',
    'structure.desc.hedge_low': 'Allowed height, design +2.',
    'structure.desc.hedge_tall': 'Breaks the hedge height rule, design 0, deduction at judging.',
    'structure.desc.bench': 'Rest and relaxation, design +2.',
    'structure.desc.flowerbed': 'Attracts insects, design +3, 5 % more yield for neighbouring crops.',
    'structure.desc.compost': 'Gives 1 compost per week (maximum 10), design +2.',
    'structure.desc.pond': 'Habitat and relaxation, design +5.',
    'structure.desc.rain_barrel': 'Stores 300 L of rainwater, design +1. For rain supply only.',
    'structure.desc.water_tank': 'Stores 1000 L of rainwater, design +2. For rain supply only.',
    'field.actions': 'Actions for this field',
    'action.buildFlat': 'Build flat bed ({cost})',
    'action.buildRaised': 'Build raised bed ({cost})',
    'action.plant': 'Plant ({cost})',
    'action.sowGreen': 'Sow green manure ({cost})',
    'action.harvest': 'Harvest',
    'action.digIn': 'Dig in green manure',
    'action.compost': 'Apply compost (1 unit)',
    'action.trimHedge': 'Cut back to 1.2 m ({cost})',
    'action.harvestTree': 'Harvest fruit',
    'action.remove': 'Clear field ({cost})',
    'build.crop': 'Crop',
    'build.method': 'Growing method',
    'build.chooseCrop': 'Choose a crop …',
    'build.chooseMethod': 'Choose a method …',
    'build.chooseStructure': 'Choose a structure …',
    'build.notInSeason': ' (not in season)',
    'build.structureLegend': 'Build a structure',
    'build.structure': 'Structure',
    'build.structureBtn': 'Build ({cost})',
    'build.plantBtn': 'Plant ({cost})',
    'build.greenBtn': 'Sow green manure ({cost})',
    'turn.end': 'Finish week',
    'turn.nextRound': 'Next round',
    'turn.quietLabel': 'Midday quiet hours',
    'turn.quietOn': 'Noisy work in the morning only',
    'turn.quietOff': 'Noisy work also at midday (−20 % cost, violation)',
    'turn.showResult': 'Show result',
    'turn.reportTitle': 'Last weekly report',
    'turn.reportEmpty': 'Finish day 7 to see the weekly report.',
    'turn.reportSummary': 'Week {week} finished. New week: {next}. Weather: {weather}.',
    'report.rain': 'Rain collects {amount} L in the store.',
    'report.shortage': { one: 'Water shortage on {count} field: {cells}. Growth pauses and health drops.', other: 'Water shortage on {count} fields: {cells}. Growth pauses and health drops.' },
    'report.waterBill': 'Water cost: {amount}.',
    'report.noEvents': 'No special events.',
    'event.neighbor_water': 'Neighbour helps with watering: +{amount} L rainwater.',
    'event.neighbor_seed_gift': 'A neighbour shares seeds: +{amount} budget.',
    'event.neighbor_compost': 'A neighbour brings compost: +{amount} units.',
    'event.board_praise': 'Board inspection: the plot is in good order. +{amount} favour points.',
    'event.board_warning': 'Board inspection: there are still issues. Check the club rules; judging will deduct points.',
    'event.snail_mitigated': 'Slugs arrive. Mixed culture, marigolds or leaf mulch keep them away: {crop} on field {cell} is untouched.',
    'event.snail_damage': 'Slugs eat at {crop} on field {cell}: health −{amount} %.',
    'event.storm_damage': 'Storm damage: {crop} on field {cell} loses {amount} % health.',
    'event.crop_died': '{crop} on field {cell} did not survive and is gone.',
    'rules.heading': 'Club rules',
    'rules.parcel': 'Plot: {area} of at most 400 m² (section 3 BKleingG)',
    'rules.lodge': 'Lodge: {area} of at most 24 m² (section 3 BKleingG)',
    'rules.productive': 'Growing area: {percent} % (club bylaws: at least {need} %)',
    'rules.quiet': 'Midday quiet: {count} violations',
    'rules.hedge': 'Hedges above 1.2 m: {count}',
    'rules.ok': 'All checked rules are met.',
    'rules.issue.hedge': { one: '! Hedge too tall: {count} hedge, only 1.2 m allowed.', other: '! Hedges too tall: {count} hedges, only 1.2 m allowed.' },
    'rules.issue.quiet': { one: '! Midday quiet: {count} violation.', other: '! Midday quiet: {count} violations.' },
    'rules.issue.productive': '! Too little growing area: {percent} % instead of at least {need} %.',
    'rules.legalTitle': 'Legal basis and note',
    'rules.bk1': 'Section 1 BKleingG: non-commercial gardening for your own use and for recreation, in a colony with shared facilities.',
    'rules.bk3': 'Section 3 BKleingG: plot at most 400 m², lodge at most 24 m² including a covered terrace, not suitable for permanent living.',
    'rules.complianceHint': 'These are game rules and do not replace legal advice. Local law, the lease and the club bylaws apply.',
    'result.title': 'Garden competition',
    'result.subtitle': 'The board has judged your plot.',
    'result.score': '{score} of 100 points',
    'result.rank': 'Place {rank} of {count}',
    'result.breakdown.harvest': 'Harvest: {points} of 40',
    'result.breakdown.design': 'Design: {points} of 20',
    'result.breakdown.care': 'Care and plant health: {points} of 20',
    'result.breakdown.rules': 'Club rules: {points} of 20',
    'result.verdict.win': 'Victory! Your plot convinces the board.',
    'result.verdict.good': 'Recognition! It is not quite enough for first place.',
    'result.verdict.weak': 'The board still sees a lot of work to do.',
    'result.rivalsTitle': 'Other places',
    'result.rivalLine': '{name}: {score} points',
    'result.youLine': 'You: {score} points, place {rank}',
    'result.rival.r1': 'The Ahrens family',
    'result.rival.r2': 'Mr Petrov',
    'result.rival.r3': 'Mrs Yilmaz',
    'result.prize': 'Prize money: {amount}',
    'result.close': 'Close result',
    'saves.title': 'Saves',
    'saves.intro': 'Store up to {max} saves in this browser. You can export or import one save as a JSON file.',
    'saves.nameLabel': 'Name for the save',
    'saves.namePlaceholder': 'e.g. My garden',
    'saves.nameHint': 'The same name overwrites the existing save. Maximum {max} saves.',
    'saves.nameRequired': 'Enter a name with at most 40 characters.',
    'saves.saveNew': 'Save as new entry',
    'saves.empty': 'No saves yet.',
    'saves.meta': 'Week {week} · {date}',
    'saves.load': 'Load',
    'saves.delete': 'Delete',
    'saves.export': 'Export current game as JSON',
    'saves.import': 'Import JSON file',
    'saves.saved': 'Save “{name}” stored.',
    'saves.loaded': 'Save “{name}” loaded.',
    'saves.deleted': 'Save “{name}” deleted.',
    'saves.exported': 'Game exported as a JSON file.',
    'saves.imported': 'Save “{name}” imported and loaded.',
    'saves.importInvalid': 'The file is not a valid Parzellen-Profi save.',
    'saves.storageError': 'Saving in this browser is not possible. Check the browser settings.',
    'saves.confirmDelete': 'Really delete the save “{name}”?',
    'saves.close': 'Close',
    'manual.title': 'Manual',
    'manual.loading': 'Loading manual …',
    'manual.error': 'The manual could not be loaded.',
    'manual.close': 'Close',
    'status.builtBed': '{bed} built on field {cell}.',
    'status.builtStructure': '{structure} built on field {cell}.',
    'status.planted': '{crop} planted on field {cell} ({method}).',
    'status.plantedRotation': '{crop} planted on field {cell} ({method}). Crop rotation warning: same family as before.',
    'status.greenManure': 'Green manure sown on field {cell}.',
    'status.harvested': '{crop} harvested on field {cell}: {units} units, {points} points.',
    'status.treeHarvested': '{structure} harvested on field {cell}: {units} units, {points} points.',
    'status.dugIn': 'Green manure dug in on field {cell}: soil fertility is now {fertility} of 5.',
    'status.compostApplied': 'Compost applied on field {cell}: soil fertility is now {fertility} of 5.',
    'status.trimmed': 'Hedge on field {cell} cut back to 1.2 m.',
    'status.removed': 'Field {cell} cleared.',
    'status.noiseWarning': 'Warning: noisy work during midday quiet hours. This counts as a violation.',
    'status.newGame': 'Plot taken over. Week {week} begins.',
    'status.continued': 'Save loaded. Continuing with week {week}.',
    'status.quietOn': 'Midday quiet is respected: noisy work in the morning only.',
    'status.quietOff': 'Midday quiet off: noisy work is 20 % cheaper but counts as a violation.',
    'status.importReadError': 'The file could not be read. Is it valid JSON?',
    'status.exportFailed': 'Export failed. Check the browser permissions.',
    'error.notGrass': 'This field is not free.',
    'error.noMoney': 'Not enough budget.',
    'error.noSpace': 'There is no room for a 2 × 2 structure here.',
    'error.notBed': 'This field is not a bed.',
    'error.bedOccupied': 'The bed is already in use.',
    'error.noCrop': 'This crop does not exist.',
    'error.outOfSeason': 'This crop cannot be planted or harvested now.',
    'error.methodNotAllowed': 'This growing method does not fit the crop.',
    'error.methodNeedsNeighbor': 'Mixed culture needs a neighbouring bed with another crop family.',
    'error.notMature': 'The harvest is not ready yet.',
    'error.noStructure': 'This structure does not exist.',
    'error.rainOnly': 'Rain stores only work with a rainwater supply.',
    'error.oneCompostOnly': 'Only one compost place is allowed.',
    'error.noCompost': 'No compost available. A compost place gives one unit each week.',
    'error.fertilityMax': 'Soil fertility is already at 5 of 5.',
    'error.notTallHedge': 'There is no tall hedge here.',
    'error.notHarvestable': 'Nothing can be harvested here right now.',
    'error.finished': 'The season is over.',
    'error.roundClosed': 'The round is over. Start the next round to continue.',
    'error.roundRunning': 'The round is still running. Wait until 24:00.',
    'error.invalidLodge': 'The lodge does not fit on these fields.',
    'error.saveFull': 'The save storage is full (maximum {max} saves). Delete an old save first.',
    'error.storage': 'Browser storage is not available or full.',
    'error.importInvalid': 'The file is not a valid save.',
    'error.importVersion': 'The file comes from a newer game version.',
    'error.importRead': 'The file could not be read.',
    'error.loadFailed': 'The save could not be loaded.',
    'cell.coverMeadow': 'Field {cell}: flower meadow, {sun}.',
    'cell.coverLawn': 'Field {cell}: lawn, {sun}.',
    'info.meadow': 'Flower meadow, {age} weeks old. From week 2 it blooms and feeds insects.',
    'info.lawn': 'Lawn, {age} weeks since sowing or mowing. Cut it from week 2 for compost; from week 5 it flowers and feeds insects.',
    'info.leafMulch': 'Covered with leaf mulch: 20 % less water need, 5 % more yield, protection against slugs.',
    'info.bedMaterial': 'Built with own wood or wood chips: lower cost.',
    'info.pruned': 'Pruned this year. The wood is in the material store.',
    'info.treeLeaves': 'In autumn the tree drops leaves for compost or leaf mulch. Prune it in winter (weeks 44–52) for wood.',
    'action.sowMeadow': 'Sow flower meadow ({cost})',
    'action.sowLawn': 'Sow lawn ({cost})',
    'action.mow': 'Mow lawn ({cost})',
    'action.clearCover': 'Remove ground cover',
    'action.mulch': 'Cover bed with leaves (1 leaf)',
    'action.prune': 'Prune tree (gives wood)',
    'action.compostLeaves': 'Compost leaves: 4 → 1 compost',
    'action.chipWood': 'Chip wood: 1 wood → 2 chips',
    'build.coverLegend': 'Ground cover',
    'build.material': 'Own material',
    'build.material.none': 'No own material',
    'build.material.wood': 'Own wood (1 wood)',
    'build.material.chips': 'Wood chips (2 chips, raised bed only)',
    'build.materialHint': 'Own wood lowers the price of a flat or raised bed. Wood chips fill a raised bed and lower its price.',
    'cycle.title': 'Garden cycle',
    'cycle.materials': 'Compost: {compost} · Leaves: {leaves} · Wood: {wood} · Chips: {chips}',
    'cycle.wildlife': 'Insects: {insects} · Birds: {birds}',
    'cycle.hint': 'Flower meadow feeds insects; insects feed birds. Birds keep slugs away and add design points. Mown grass, 4 leaves, hedge cuttings and tree wood feed the garden.',
    'status.meadowSown': 'Flower meadow sown on field {cell}.',
    'status.lawnSown': 'Lawn sown on field {cell}.',
    'status.mown': 'Lawn on field {cell} mown. Grass cuttings give 1 compost unit.',
    'status.mownPlain': 'Lawn on field {cell} mown. No room in the compost store, so the cuttings stay on the field.',
    'status.coverCleared': 'Ground cover on field {cell} removed.',
    'status.mulched': 'Bed on field {cell} covered with leaves.',
    'status.pruned': 'Tree on field {cell} pruned: +{wood} wood.',
    'status.chipped': 'Wood chipped: {wood} wood became {chips} chips.',
    'status.leavesComposted': 'Leaves composted: the compost store now holds {compost} units.',
    'error.coverOccupied': 'This field already has a meadow or lawn. Remove the cover first.',
    'error.noCover': 'This field has no meadow or lawn.',
    'error.notLawn': 'Only a lawn can be mown. Remove a meadow first.',
    'error.notGrown': 'The lawn is still too short. Wait two weeks after sowing or mowing.',
    'error.noWood': 'Not enough wood. Prune a tree in winter (weeks 44–52).',
    'error.noChips': 'Not enough wood chips. Chip wood first: 1 wood gives 2 chips.',
    'error.noLeaves': 'Not enough leaves. Trees drop leaves in autumn.',
    'error.chipsRaisedOnly': 'Wood chips are only for raised beds.',
    'error.notTree': 'There is no tree here.',
    'error.pruneSeason': 'Trees are pruned in winter, from week 44 to week 52.',
    'error.alreadyPruned': 'This tree was already pruned this year.',
    'error.alreadyMulched': 'This bed already has leaf mulch.',
    'error.noCompostPlace': 'Build a compost place first.',
    'error.compostFull': 'The compost store is full (maximum 10 units). Apply compost first.',
    'event.snail_birds': 'Birds keep slugs away: {crop} on field {cell} is untouched.',
    'report.leaves': 'Autumn: the trees drop {amount} leaves for compost or leaf mulch.',
    'result.medalsTitle': 'Medals',
    'result.medal.yield': 'Most yield',
    'result.medal.eco': 'Most ecological garden',
    'result.medal.autarky': 'Self-sufficiency',
    'result.medal.progress': '{value} of {target} points',
    'result.medal.earned': 'Medal earned',
    'result.medal.missed': 'Not reached',
    'error.unknown': 'Something went wrong. Please try again.'
  };

  var DE = {
    'app.title': 'Parzellen-Profi',
    'app.kicker': 'Kleingarten-Simulation',
    'app.copyright': '© 2026 Parzellen-Profi Contributors',
    'app.license': 'Freie Software unter GPL-3.0-only',
    'app.version': 'Version {version}',
    'nav.help': 'Anleitung',
    'nav.saves': 'Spielstände',
    'nav.language': 'Sprache',
    'a11y.skip': 'Zum Hauptinhalt springen',
    'a11y.langChanged': 'Sprache auf {language} umgestellt.',
    'start.lead': 'Du übernimmst eine verwilderte Kleingarten-Parzelle und machst sie in einer Saison zu einem blühenden Garten. Du baust Obst und Gemüse an, hältst die Vereinsregeln ein und stellst deine Parzelle beim jährlichen Gartenwettbewerb dem Vorstand vor.',
    'start.goal': 'Jede Woche entscheidest du, was du säst, baust und verbesserst. Wetter, Wasser, Schatten und Fruchtfolge beeinflussen deine Ernte. Nach Woche 52 vergibt der Vorstand bis zu 100 Punkte.',
    'start.start': 'Spiel starten',
    'start.continue': 'Letzten Spielstand fortsetzen',
    'start.manual': 'Anleitung',
    'start.language': 'Sprache',
    'start.factsTitle': 'Das erwartet dich',
    'start.fact1': '384 m² Parzelle im 24 × 16 Raster, mit einer Laube von höchstens 24 m² nach § 3 des Bundeskleingartengesetzes (BKleingG).',
    'start.fact2': 'Sechs Wetterlagen, vier Jahreszeiten und realistische Anbau- und Erntezeiten für 15 Kulturen.',
    'start.fact3': 'Sieben Anbauweisen, von Direktsaat und Vorzucht bis Mischkultur, Mulchen und Gründüngung.',
    'start.fact4': 'Wasseranschluss oder Regenwasser: Ohne Anschluss musst du genug Wasser in Tonnen und Tanks sammeln.',
    'setup.title': 'Neue Parzelle anlegen',
    'setup.lead': 'Wähle Wasserquelle und Laube. Setze die Laube dann auf ein freies Feld; sie bleibt für die Saison stehen.',
    'setup.supplyLegend': 'Wasserquelle',
    'setup.supplyTap': 'Wasseranschluss',
    'setup.supplyTapHint': 'Einmalige Grundgebühr {fee}. Jeder verbrauchte Liter kostet {price}. Kein Speicher nötig.',
    'setup.supplyRain': 'Nur Regenwasser',
    'setup.supplyRainHint': 'Kein Anschluss. Du sammelst Regen über das Laubendach und brauchst Tonnen oder Tanks. Ohne Wasser stellen die Pflanzen das Wachstum ein.',
    'setup.lodgeLegend': 'Laube',
    'setup.lodgeSelect': 'Laubentyp',
    'setup.lodge.small': 'Kleine Laube (4 × 2 Felder, 8 m²)',
    'setup.lodge.medium': 'Mittlere Laube (4 × 4 Felder, 16 m²)',
    'setup.lodge.large': 'Große Laube (6 × 4 Felder, 24 m²)',
    'setup.rotate': 'Laube drehen',
    'setup.orientation': 'Ausrichtung: {width} × {height} Felder, {area} m²',
    'setup.quietLegend': 'Lärmregeln',
    'setup.quietLabel': 'Mittagsruhe einhalten (Lärmarbeiten nur vormittags)',
    'setup.quietHint': 'Ohne Haken kosten Lärmarbeiten 20 % weniger, gelten aber als Verstoß gegen die Mittagsruhe (13–15 Uhr).',
    'setup.placeLegend': 'Laube platzieren',
    'setup.placeHint': 'Tippe auf ein Feld. Die Laube belegt die Felder rechts und darunter in Leserichtung. Du kannst sie vorher drehen.',
    'setup.validPlace': 'Laube platziert: {area} m². Sie lässt sich später nicht versetzen.',
    'setup.invalidPlace': 'Die Laube passt dort nicht. Wähle ein anderes Feld.',
    'setup.errorNotPlaced': 'Platziere zuerst die Laube.',
    'setup.start': 'Parzelle übernehmen',
    'setup.back': 'Zurück',
    'game.title': 'Deine Parzelle',
    'hud.label': 'Spielstand',
    'field.heading': 'Ausgewähltes Feld',
    'turn.label': 'Runden- und Wochensteuerung',
    'hud.season': 'Jahreszeit',
    'hud.weather': 'Wetter',
    'hud.budget': 'Budget',
    'hud.water': 'Wasser',
    'hud.score': 'Wettbewerb',
    'hud.rules': 'Vereinsregeln',
    'hud.week': 'Woche {week} von {max}',
    'hud.tempRain': '{temp} °C · {rain} mm Regen',
    'hud.tapDetail': 'Anschluss · {liters} L verbraucht',
    'hud.rainDetail': '{stored} von {capacity} L gespeichert',
    'hud.scoreDetail': '{score} von 100 Punkten',
    'hud.rulesOk': 'Alle Prüfungen bestanden',
    'hud.rulesIssues': { one: '{count} offener Punkt', other: '{count} offene Punkte' },
    'season.spring': 'Frühling',
    'season.summer': 'Sommer',
    'season.autumn': 'Herbst',
    'season.winter': 'Winter',
    'weather.sunny': 'Sonnig',
    'weather.cloudy': 'Bewölkt',
    'weather.rain': 'Regen',
    'weather.heat': 'Hitzewelle',
    'weather.storm': 'Sturm',
    'weather.dry': 'Trockenphase',
    'garden.heading': 'Gartenplan',
    'garden.aria': 'Gartenraster mit 24 Spalten und 16 Reihen',
    'garden.summary': 'Beete: {beds} · bepflanzt: {planted} · Bäume: {trees} · Schattenfelder: {shaded} · erntereif: {ready}',
    'garden.legendTitle': 'Zeichenerklärung',
    'garden.legendShade': 'Schraffur: Schatten von Laube oder Baum',
    'garden.legendReady': '✓ erntereif',
    'garden.legendThirsty': '! Wassermangel',
    'garden.legendHalf': 'Teil des Gartens',
    'garden.view.af': 'Feld A–F',
    'garden.view.gl': 'Feld G–L',
    'garden.view.mr': 'Feld M–R',
    'garden.view.sx': 'Feld S–X',
    'garden.sun.none': 'vollsonnig',
    'garden.sun.some': 'halbschattig',
    'garden.sun.heavy': 'schattig',
    'garden.sun.night': 'nachts',
    'sun.heading': 'Tagesverlauf',
    'sun.day': 'Tag {day} von {days}',
    'sun.track': 'Sonnenstand um {time}: {phase}. Sonnenaufgang um {rise}, Sonnenuntergang um {set}.',
    'sun.times': 'Sonnenaufgang {rise} · Sonnenuntergang {set}',
    'sun.phase.night': 'Nacht',
    'sun.phase.sunrise': 'Sonnenaufgang',
    'sun.phase.morning': 'Morgenlicht',
    'sun.phase.midday': 'Mittagssonne',
    'sun.phase.afternoon': 'Nachmittagssonne',
    'sun.phase.sunset': 'Sonnenuntergang',
    'sun.speedLabel': 'Tempo',
    'sun.pause': 'Pause',
    'sun.speedOption': '{speed}×',
    'sun.speedAria': 'Tempo {speed}-fach',
    'sun.runningHint': 'Runde läuft mit {speed}×: Ein Tag dauert {seconds} Sekunden.',
    'sun.pausedHint': 'Runde pausiert um {time}. Wähle ein Tempo zum Fortsetzen.',
    'sun.closedHint': 'Runde um 24:00 beendet. Starte die nächste Runde.',
    'sun.dayEnded': 'Tag {day} von {days} ist um 24:00 beendet. Starte die nächste Runde.',
    'sun.roundStarted': 'Tag {day} von {days} gestartet.',
    'cell.emptyGrass': 'Feld {cell}: Gras, {sun}.',
    'cell.lodge': 'Feld {cell}: Laube, {area} m², {sun}.',
    'cell.emptyBed': 'Feld {cell}: leeres {bedType}, {sun}. Bodenfruchtbarkeit {fertility} von 5.',
    'cell.growing': 'Feld {cell}: {crop}, {method}, Wachstum {progress} %, Gesundheit {health} %, {sun}.',
    'cell.ready': 'Feld {cell}: {crop}, erntereif, Gesundheit {health} %, {sun}.',
    'cell.greenManure': 'Feld {cell}: Gründüngung, Wachstum {progress} %, {sun}.',
    'cell.greenManureReady': 'Feld {cell}: Gründüngung, bereit zum Einarbeiten, {sun}.',
    'cell.tree': 'Feld {cell}: {structure}, {sun}.',
    'cell.treeReady': 'Feld {cell}: {structure}, erntereif, {sun}.',
    'cell.structure': 'Feld {cell}: {structure}, {sun}.',
    'bed.flat': 'Flachbeet',
    'bed.raised': 'Hochbeet',
    'info.empty': 'Wähle ein Feld im Gartenplan, um Hinweise und Aktionen zu sehen.',
    'info.grass': 'Freies Feld. Baue hier ein Beet oder eine Struktur.',
    'info.fertility': 'Bodenfruchtbarkeit: {fertility} von 5',
    'info.progress': 'Wachstum: {progress} %',
    'info.ready': 'Erntereif.',
    'info.health': 'Gesundheit: {health} %',
    'info.method': 'Anbauweise: {method}. {description}',
    'info.raised': 'Hochbeet: schnelleres Wachstum, 20 % mehr Wasser, 12 % mehr Ertrag.',
    'info.sun': 'Sonne: {sun}. Sonnenliebende Kulturen verlieren im Schatten Ertrag.',
    'info.waterNeed': 'Wasserbedarf diese Woche: etwa {liters} L',
    'info.area': 'Fläche: {area} m²',
    'info.lodge': 'Laube: {kind}, {area} m². § 3 BKleingG erlaubt höchstens 24 m² und kein dauerndes Wohnen.',
    'info.hedgeTall': 'Hecke 1,8 m hoch. Erlaubt sind nur 1,2 m. Der Vorstand wertet das als Verstoß.',
    'info.hedgeLow': 'Hecke 1,2 m hoch. Die Heckenhöhe ist eingehalten.',
    'info.treeHarvest': 'Fruchternte von Woche {from} bis Woche {to}.',
    'info.treeHarvested': 'Für dieses Jahr abgeerntet.',
    'info.treeShade': 'Wirft Schatten nach Nordosten. Sonnenliebende Kulturen darunter wachsen schlechter.',
    'info.compostBin': 'Kompostlager: {amount} Einheiten (höchstens 10). Jede Woche kommt eine Einheit dazu, solange Platz ist.',
    'info.waterStore': 'Wasserspeicher: {stored} von {capacity} L. Regen wird über das Laubendach aufgefangen.',
    'info.structureRain': 'Regenspeicher: {capacity} L.',
    'info.beauty': 'Wert für die Gestaltung: {points} Punkte.',
    'info.rotationWarning': 'Fruchtwechsel: {family} stand hier zuletzt.',
    'info.greenManure': 'Gründüngung für 8 Wochen. Eingearbeitet bringt sie +2 Bodenfruchtbarkeit.',
    'info.lodgeKind.small': 'klein',
    'info.lodgeKind.medium': 'mittel',
    'info.lodgeKind.large': 'groß',
    'crop.radish': 'Radieschen',
    'crop.lettuce': 'Salat',
    'crop.spinach': 'Spinat',
    'crop.carrot': 'Möhre',
    'crop.potato': 'Kartoffel',
    'crop.tomato': 'Tomate',
    'crop.cucumber': 'Gurke',
    'crop.zucchini': 'Zucchini',
    'crop.bush_bean': 'Buschbohne',
    'crop.pea': 'Erbse',
    'crop.onion': 'Zwiebel',
    'crop.kohlrabi': 'Kohlrabi',
    'crop.pumpkin': 'Kürbis',
    'crop.herbs': 'Kräuter',
    'crop.marigold': 'Ringelblume',
    'crop.option': '{crop} · {family} · {weeks} Wochen · {water} L pro Woche',
    'family.root': 'Wurzelgemüse',
    'family.leafy': 'Blattgemüse',
    'family.brassica': 'Kohlgemüse',
    'family.fruiting': 'Fruchtgemüse',
    'family.legume': 'Hülsenfrüchte',
    'family.herb': 'Kräuter',
    'family.flower': 'Blumen',
    'family.green_manure': 'Gründüngung',
    'method.direct': 'Direktsaat',
    'method.seedling': 'Vorzucht',
    'method.rows': 'Reihensaat',
    'method.mixed': 'Mischkultur',
    'method.mulch': 'Mulchen',
    'method.squarefoot': 'Quadratmeterbeet',
    'method.green_manure': 'Gründüngung',
    'method.desc.direct': 'Samen direkt ins Beet. Günstig, nur für Kulturen mit Direktsaat.',
    'method.desc.seedling': 'Jungpflanzen setzen. 15 % mehr Ertrag, etwas schneller, teurer.',
    'method.desc.rows': 'Saat in Reihen. 8 % mehr Ertrag, etwas schneller.',
    'method.desc.mixed': 'Braucht ein Nachbarbeet mit anderer Kulturfamilie. 15 % mehr Ertrag, 10 % weniger Wasser, schützt vor Schnecken.',
    'method.desc.mulch': 'Boden abdecken. 35 % weniger Wasser, 5 % mehr Ertrag.',
    'method.desc.squarefoot': 'Dicht gepflanzt. 25 % mehr Ertrag, 20 % mehr Wasser.',
    'method.desc.green_manure': 'Bodenkur für 8 Wochen. Danach einarbeiten: +2 Bodenfruchtbarkeit.',
    'structure.tree_apple': 'Apfelbaum',
    'structure.tree_pear': 'Birnbaum',
    'structure.tree_shade': 'Schattenbaum (Linde)',
    'structure.hedge_low': 'Hecke, 1,2 m',
    'structure.hedge_tall': 'Hecke, 1,8 m (Verstoß)',
    'structure.bench': 'Bank',
    'structure.flowerbed': 'Blumenbeet',
    'structure.compost': 'Kompostplatz',
    'structure.pond': 'Teich',
    'structure.rain_barrel': 'Regentonne, 300 L',
    'structure.water_tank': 'Wassertank, 1000 L',
    'structure.desc.tree_apple': 'Früchte in Woche 38–44, wirft Schatten, Gestaltung +4.',
    'structure.desc.tree_pear': 'Früchte in Woche 37–43, wirft Schatten, Gestaltung +4.',
    'structure.desc.tree_shade': 'Kein Obst, viel Schatten, Gestaltung +4.',
    'structure.desc.hedge_low': 'Erlaubte Höhe, Gestaltung +2.',
    'structure.desc.hedge_tall': 'Verstoß gegen die Heckenhöhe, Gestaltung 0, Abzug bei der Bewertung.',
    'structure.desc.bench': 'Erholung, Gestaltung +2.',
    'structure.desc.flowerbed': 'Lockt Insekten, Gestaltung +3, 5 % mehr Ertrag für angrenzende Kulturen.',
    'structure.desc.compost': 'Liefert 1 Kompost pro Woche (höchstens 10), Gestaltung +2.',
    'structure.desc.pond': 'Lebensraum und Erholung, Gestaltung +5.',
    'structure.desc.rain_barrel': 'Speichert 300 L Regenwasser, Gestaltung +1. Nur bei Regenwasser.',
    'structure.desc.water_tank': 'Speichert 1000 L Regenwasser, Gestaltung +2. Nur bei Regenwasser.',
    'field.actions': 'Aktionen für dieses Feld',
    'action.buildFlat': 'Flachbeet bauen ({cost})',
    'action.buildRaised': 'Hochbeet bauen ({cost})',
    'action.plant': 'Anbauen ({cost})',
    'action.sowGreen': 'Gründüngung säen ({cost})',
    'action.harvest': 'Ernten',
    'action.digIn': 'Gründüngung einarbeiten',
    'action.compost': 'Kompost ausbringen (1 Einheit)',
    'action.trimHedge': 'Auf 1,2 m zurückschneiden ({cost})',
    'action.harvestTree': 'Obst ernten',
    'action.remove': 'Feld räumen ({cost})',
    'build.crop': 'Kultur',
    'build.method': 'Anbauweise',
    'build.chooseCrop': 'Kultur wählen …',
    'build.chooseMethod': 'Anbauweise wählen …',
    'build.chooseStructure': 'Struktur wählen …',
    'build.notInSeason': ' (nicht in Saison)',
    'build.structureLegend': 'Struktur bauen',
    'build.structure': 'Struktur',
    'build.structureBtn': 'Bauen ({cost})',
    'build.plantBtn': 'Anbauen ({cost})',
    'build.greenBtn': 'Gründüngung säen ({cost})',
    'turn.end': 'Woche abschließen',
    'turn.nextRound': 'Nächste Runde',
    'turn.quietLabel': 'Mittagsruhe',
    'turn.quietOn': 'Lärmarbeiten nur vormittags',
    'turn.quietOff': 'Lärmarbeiten auch mittags (−20 % Kosten, Verstoß)',
    'turn.showResult': 'Ergebnis ansehen',
    'turn.reportTitle': 'Letzter Wochenbericht',
    'turn.reportEmpty': 'Beende Tag 7, um den Wochenbericht zu sehen.',
    'turn.reportSummary': 'Woche {week} abgeschlossen. Neue Woche: {next}. Wetter: {weather}.',
    'report.rain': 'Regen sammelt {amount} L im Speicher.',
    'report.shortage': { one: 'Wassermangel auf {count} Feld: {cells}. Wachstum pausiert, Gesundheit sinkt.', other: 'Wassermangel auf {count} Feldern: {cells}. Wachstum pausiert, Gesundheit sinkt.' },
    'report.waterBill': 'Wasserkosten: {amount}.',
    'report.noEvents': 'Keine besonderen Vorkommnisse.',
    'event.neighbor_water': 'Nachbarin hilft beim Gießen: +{amount} L Regenwasser.',
    'event.neighbor_seed_gift': 'Nachbar teilt Saatgut: +{amount} Budget.',
    'event.neighbor_compost': 'Nachbar bringt Kompost vorbei: +{amount} Einheiten.',
    'event.board_praise': 'Vorstandskontrolle: Die Parzelle ist in gutem Zustand. +{amount} Gunstpunkte.',
    'event.board_warning': 'Vorstandskontrolle: Es gibt noch Mängel. Prüfe die Vereinsregeln; die Bewertung zieht Punkte ab.',
    'event.snail_mitigated': 'Schnecken kommen. Mischkultur, Ringelblumen oder Laubmulch halten sie fern: {crop} auf Feld {cell} bleibt unversehrt.',
    'event.snail_damage': 'Schnecken fressen an {crop} auf Feld {cell}: Gesundheit −{amount} %.',
    'event.storm_damage': 'Sturmschaden: {crop} auf Feld {cell} verliert {amount} % Gesundheit.',
    'event.crop_died': '{crop} auf Feld {cell} hat es nicht geschafft und ist verschwunden.',
    'rules.heading': 'Vereinsregeln',
    'rules.parcel': 'Parzelle: {area} von höchstens 400 m² (§ 3 BKleingG)',
    'rules.lodge': 'Laube: {area} von höchstens 24 m² (§ 3 BKleingG)',
    'rules.productive': 'Anbaufläche: {percent} % (Vereinssatzung: mindestens {need} %)',
    'rules.quiet': 'Mittagsruhe: {count} Verstöße',
    'rules.hedge': 'Hecken über 1,2 m: {count}',
    'rules.ok': 'Alle geprüften Regeln sind eingehalten.',
    'rules.issue.hedge': { one: '! Hecke zu hoch: {count} Stück, erlaubt sind nur 1,2 m.', other: '! Hecken zu hoch: {count} Stück, erlaubt sind nur 1,2 m.' },
    'rules.issue.quiet': { one: '! Mittagsruhe: {count} Verstoß.', other: '! Mittagsruhe: {count} Verstöße.' },
    'rules.issue.productive': '! Zu wenig Anbaufläche: {percent} % statt mindestens {need} %.',
    'rules.legalTitle': 'Rechtsgrundlagen und Hinweis',
    'rules.bk1': '§ 1 BKleingG: nicht erwerbsmäßige gärtnerische Nutzung für den Eigenbedarf und zur Erholung, in einer Anlage mit gemeinschaftlichen Einrichtungen.',
    'rules.bk3': '§ 3 BKleingG: Parzelle höchstens 400 m², Laube höchstens 24 m² einschließlich überdachtem Freisitz, nicht zum dauernden Wohnen geeignet.',
    'rules.complianceHint': 'Das sind Spielregeln und keine Rechtsberatung. Es gelten Gesetz, Pachtvertrag und Satzung vor Ort.',
    'result.title': 'Gartenwettbewerb',
    'result.subtitle': 'Der Vorstand hat deine Parzelle bewertet.',
    'result.score': '{score} von 100 Punkten',
    'result.rank': 'Platz {rank} von {count}',
    'result.breakdown.harvest': 'Ertrag und Ernte: {points} von 40',
    'result.breakdown.design': 'Gestaltung: {points} von 20',
    'result.breakdown.care': 'Pflege und Pflanzengesundheit: {points} von 20',
    'result.breakdown.rules': 'Vereinsregeln: {points} von 20',
    'result.verdict.win': 'Sieg! Deine Parzelle überzeugt den Vorstand.',
    'result.verdict.good': 'Anerkennung! Für Platz 1 reicht es noch nicht.',
    'result.verdict.weak': 'Der Vorstand sieht noch viel Arbeit.',
    'result.rivalsTitle': 'Weitere Plätze',
    'result.rivalLine': '{name}: {score} Punkte',
    'result.youLine': 'Du: {score} Punkte, Platz {rank}',
    'result.rival.r1': 'Familie Ahrens',
    'result.rival.r2': 'Herr Petrov',
    'result.rival.r3': 'Frau Yilmaz',
    'result.prize': 'Preisgeld: {amount}',
    'result.close': 'Ergebnis schließen',
    'saves.title': 'Spielstände',
    'saves.intro': 'Speichere bis zu {max} Stände in diesem Browser. Einen Stand kannst du als JSON-Datei exportieren oder importieren.',
    'saves.nameLabel': 'Name für den Stand',
    'saves.namePlaceholder': 'z. B. Mein Garten',
    'saves.nameHint': 'Ein gleicher Name überschreibt den vorhandenen Stand. Höchstens {max} Stände.',
    'saves.nameRequired': 'Gib einen Namen mit höchstens 40 Zeichen ein.',
    'saves.saveNew': 'Als neuen Stand speichern',
    'saves.empty': 'Noch keine Spielstände gespeichert.',
    'saves.meta': 'Woche {week} · {date}',
    'saves.load': 'Laden',
    'saves.delete': 'Löschen',
    'saves.export': 'Aktuellen Stand als JSON exportieren',
    'saves.import': 'JSON-Datei importieren',
    'saves.saved': 'Stand „{name}“ gespeichert.',
    'saves.loaded': 'Stand „{name}“ geladen.',
    'saves.deleted': 'Stand „{name}“ gelöscht.',
    'saves.exported': 'Spielstand als JSON-Datei exportiert.',
    'saves.imported': 'Stand „{name}“ importiert und geladen.',
    'saves.importInvalid': 'Die Datei ist kein gültiger Parzellen-Profi-Spielstand.',
    'saves.storageError': 'Speichern im Browser nicht möglich. Prüfe die Browser-Einstellungen.',
    'saves.confirmDelete': 'Stand „{name}“ wirklich löschen?',
    'saves.close': 'Schließen',
    'manual.title': 'Anleitung',
    'manual.loading': 'Anleitung wird geladen …',
    'manual.error': 'Die Anleitung konnte nicht geladen werden.',
    'manual.close': 'Schließen',
    'status.builtBed': '{bed} auf Feld {cell} gebaut.',
    'status.builtStructure': '{structure} auf Feld {cell} gebaut.',
    'status.planted': '{crop} auf Feld {cell} angebaut ({method}).',
    'status.plantedRotation': '{crop} auf Feld {cell} angebaut ({method}). Fruchtwechsel beachten: gleiche Familie wie zuvor.',
    'status.greenManure': 'Gründüngung auf Feld {cell} gesät.',
    'status.harvested': '{crop} auf Feld {cell} geerntet: {units} Einheiten, {points} Punkte.',
    'status.treeHarvested': '{structure} auf Feld {cell} abgeerntet: {units} Einheiten, {points} Punkte.',
    'status.dugIn': 'Gründüngung auf Feld {cell} eingearbeitet: Bodenfruchtbarkeit jetzt {fertility} von 5.',
    'status.compostApplied': 'Kompost auf Feld {cell} ausgebracht: Bodenfruchtbarkeit jetzt {fertility} von 5.',
    'status.trimmed': 'Hecke auf Feld {cell} auf 1,2 m zurückgeschnitten.',
    'status.removed': 'Feld {cell} geräumt.',
    'status.noiseWarning': 'Achtung: Lärmarbeit während der Mittagsruhe. Das zählt als Verstoß.',
    'status.newGame': 'Parzelle übernommen. Woche {week} beginnt.',
    'status.continued': 'Spielstand geladen. Weiter mit Woche {week}.',
    'status.quietOn': 'Mittagsruhe wird eingehalten: Lärmarbeiten nur vormittags.',
    'status.quietOff': 'Mittagsruhe aus: Lärmarbeiten sind 20 % günstiger, zählen aber als Verstoß.',
    'status.importReadError': 'Die Datei konnte nicht gelesen werden. Ist es eine gültige JSON-Datei?',
    'status.exportFailed': 'Export fehlgeschlagen. Prüfe die Browser-Berechtigungen.',
    'error.notGrass': 'Dieses Feld ist nicht frei.',
    'error.noMoney': 'Nicht genug Budget.',
    'error.noSpace': 'Hier ist kein Platz für ein Bauwerk von 2 × 2 Kacheln.',
    'error.notBed': 'Dieses Feld ist kein Beet.',
    'error.bedOccupied': 'Das Beet ist schon belegt.',
    'error.noCrop': 'Diese Kultur gibt es nicht.',
    'error.outOfSeason': 'Diese Kultur kann jetzt nicht angebaut oder geerntet werden.',
    'error.methodNotAllowed': 'Diese Anbauweise passt nicht zur Kultur.',
    'error.methodNeedsNeighbor': 'Mischkultur braucht ein Nachbarbeet mit einer anderen Kulturfamilie.',
    'error.notMature': 'Die Ernte ist noch nicht reif.',
    'error.noStructure': 'Diese Struktur gibt es nicht.',
    'error.rainOnly': 'Regenspeicher gehen nur bei Regenwasser-Versorgung.',
    'error.oneCompostOnly': 'Es ist nur ein Kompostplatz erlaubt.',
    'error.noCompost': 'Kein Kompost vorhanden. Ein Kompostplatz liefert jede Woche eine Einheit.',
    'error.fertilityMax': 'Die Bodenfruchtbarkeit ist schon bei 5 von 5.',
    'error.notTallHedge': 'Hier steht keine zu hohe Hecke.',
    'error.notHarvestable': 'Hier kann gerade nichts geerntet werden.',
    'error.finished': 'Die Saison ist beendet.',
    'error.roundClosed': 'Die Runde ist beendet. Starte die nächste Runde, um weiterzumachen.',
    'error.roundRunning': 'Die Runde läuft noch. Warte bis 24:00.',
    'error.invalidLodge': 'Die Laube passt nicht auf diese Felder.',
    'error.saveFull': 'Der Speicher für Spielstände ist voll (höchstens {max} Stände). Lösche zuerst einen alten Stand.',
    'error.storage': 'Der Browser-Speicher ist nicht verfügbar oder voll.',
    'error.importInvalid': 'Die Datei ist kein gültiger Spielstand.',
    'error.importVersion': 'Die Datei stammt aus einer neueren Spielversion.',
    'error.importRead': 'Die Datei konnte nicht gelesen werden.',
    'error.loadFailed': 'Der Spielstand konnte nicht geladen werden.',
    'cell.coverMeadow': 'Feld {cell}: Blumenwiese, {sun}.',
    'cell.coverLawn': 'Feld {cell}: Rasen, {sun}.',
    'info.meadow': 'Blumenwiese, {age} Wochen alt. Ab Woche 2 blüht sie und lockt Insekten an.',
    'info.lawn': 'Rasen, {age} Wochen seit Saat oder Mahd. Ab Woche 2 mähen für Kompost; ab Woche 5 blüht er und lockt Insekten an.',
    'info.leafMulch': 'Mit Laub abgedeckt: 20 % weniger Wasserbedarf, 5 % mehr Ertrag, Schutz vor Schnecken.',
    'info.bedMaterial': 'Mit eigenem Holz oder Häckselgut gebaut: geringere Kosten.',
    'info.pruned': 'In diesem Jahr beschnitten. Das Holz liegt im Materiallager.',
    'info.treeLeaves': 'Im Herbst fallen Laub für Kompost oder Beetabdeckung. Beschnitt im Winter (Woche 44–52) liefert Holz.',
    'action.sowMeadow': 'Blumenwiese säen ({cost})',
    'action.sowLawn': 'Rasen säen ({cost})',
    'action.mow': 'Rasen mähen ({cost})',
    'action.clearCover': 'Gründecke entfernen',
    'action.mulch': 'Beet mit Laub abdecken (1 Laub)',
    'action.prune': 'Baum beschneiden (liefert Holz)',
    'action.compostLeaves': 'Laub kompostieren: 4 → 1 Kompost',
    'action.chipWood': 'Holz häckseln: 1 Holz → 2 Häckselgut',
    'build.coverLegend': 'Gründecke',
    'build.material': 'Eigenes Material',
    'build.material.none': 'Kein eigenes Material',
    'build.material.wood': 'Eigenes Holz (1 Holz)',
    'build.material.chips': 'Häckselgut (2 Häcksel, nur Hochbeet)',
    'build.materialHint': 'Eigenes Holz senkt den Preis von Flach- und Hochbeet. Häckselgut füllt ein Hochbeet und senkt dessen Preis.',
    'cycle.title': 'Gartenkreislauf',
    'cycle.materials': 'Kompost: {compost} · Laub: {leaves} · Holz: {wood} · Häckselgut: {chips}',
    'cycle.wildlife': 'Insekten: {insects} · Vögel: {birds}',
    'cycle.hint': 'Blumenwiese lockt Insekten an, Insekten locken Vögel an. Vögel halten Schnecken fern und geben Gestaltungspunkte. Gemähter Rasen, 4 Laub, Heckenschnitt und Holz ernähren den Garten.',
    'status.meadowSown': 'Blumenwiese auf Feld {cell} gesät.',
    'status.lawnSown': 'Rasen auf Feld {cell} gesät.',
    'status.mown': 'Rasen auf Feld {cell} gemäht. Der Grasschnitt gibt 1 Kompost.',
    'status.mownPlain': 'Rasen auf Feld {cell} gemäht. Im Kompostlager ist kein Platz, der Schnitt bleibt auf dem Feld.',
    'status.coverCleared': 'Gründecke auf Feld {cell} entfernt.',
    'status.mulched': 'Beet auf Feld {cell} mit Laub abgedeckt.',
    'status.pruned': 'Baum auf Feld {cell} beschnitten: +{wood} Holz.',
    'status.chipped': 'Holz gehäckselt: {wood} Holz wurden zu {chips} Häckselgut.',
    'status.leavesComposted': 'Laub kompostiert: Das Kompostlager hat jetzt {compost} Einheiten.',
    'error.coverOccupied': 'Auf diesem Feld wächst schon Wiese oder Rasen. Entferne zuerst die Gründecke.',
    'error.noCover': 'Dieses Feld hat keine Wiese und keinen Rasen.',
    'error.notLawn': 'Nur Rasen kann gemäht werden. Entferne zuerst die Blumenwiese.',
    'error.notGrown': 'Der Rasen ist noch zu kurz. Warte nach Saat oder Mahd zwei Wochen.',
    'error.noWood': 'Nicht genug Holz. Beschneide im Winter (Woche 44–52) einen Baum.',
    'error.noChips': 'Nicht genug Häckselgut. Häcksle zuerst Holz: 1 Holz gibt 2 Häcksel.',
    'error.noLeaves': 'Nicht genug Laub. Bäume verlieren im Herbst Blätter.',
    'error.chipsRaisedOnly': 'Häckselgut gibt es nur für Hochbeete.',
    'error.notTree': 'Hier steht kein Baum.',
    'error.pruneSeason': 'Bäume werden im Winter beschnitten, von Woche 44 bis 52.',
    'error.alreadyPruned': 'Dieser Baum wurde in diesem Jahr schon beschnitten.',
    'error.alreadyMulched': 'Dieses Beet hat schon Laubmulch.',
    'error.noCompostPlace': 'Baue zuerst einen Kompostplatz.',
    'error.compostFull': 'Das Kompostlager ist voll (höchstens 10 Einheiten). Bringe zuerst Kompost aus.',
    'event.snail_birds': 'Vögel halten Schnecken fern: {crop} auf Feld {cell} bleibt unversehrt.',
    'report.leaves': 'Herbst: Die Bäume lassen {amount} Laub für Kompost oder Beetabdeckung fallen.',
    'result.medalsTitle': 'Medaillen',
    'result.medal.yield': 'Höchster Ertrag',
    'result.medal.eco': 'Ökologischster Garten',
    'result.medal.autarky': 'Autarkie',
    'result.medal.progress': '{value} von {target} Punkten',
    'result.medal.earned': 'Medaille erhalten',
    'result.medal.missed': 'Nicht erreicht',
    'error.unknown': 'Etwas ist schiefgelaufen. Bitte versuche es noch einmal.'
  };

  var data = { en: EN };
  var current = 'en';
  var dir = 'ltr';
  var pluralRules = {};

  function isSupported(code) {
    for (var i = 0; i < LANGUAGES.length; i += 1) {
      if (LANGUAGES[i].code === code) {
        return true;
      }
    }
    return false;
  }

  function languageInfo(code) {
    for (var i = 0; i < LANGUAGES.length; i += 1) {
      if (LANGUAGES[i].code === code) {
        return LANGUAGES[i];
      }
    }
    return LANGUAGES[0];
  }

  function resolveLanguage(tag) {
    if (typeof tag !== 'string' || !tag) {
      return 'en';
    }
    var base = tag.toLowerCase().split('-')[0];
    return isSupported(base) ? base : 'en';
  }

  function registerLocale(code, dict) {
    if (typeof code === 'string' && isSupported(code) && dict && typeof dict === 'object') {
      data[code] = dict;
    }
  }

  function loadLocale(code) {
    if (code === 'en') {
      return Promise.resolve(true);
    }
    if (data[code]) {
      return Promise.resolve(true);
    }
    return new Promise(function (resolve) {
      if (typeof document === 'undefined' || !document.createElement) {
        resolve(false);
        return;
      }
      var script = document.createElement('script');
      var done = false;
      function finish(ok) {
        if (done) {
          return;
        }
        done = true;
        resolve(ok);
      }
      script.src = 'locales/' + code + '.js';
      script.async = true;
      script.onload = function () {
        finish(Boolean(data[code]));
      };
      script.onerror = function () {
        finish(false);
      };
      (document.head || document.documentElement).appendChild(script);
    });
  }

  function applyDocumentLanguage() {
    if (typeof document === 'undefined' || !document.documentElement) {
      return;
    }
    document.documentElement.lang = current;
    document.documentElement.dir = dir;
  }

  function setLanguage(code) {
    var wanted = isSupported(code) ? code : 'en';
    if (wanted === 'en') {
      current = 'en';
      dir = 'ltr';
      applyDocumentLanguage();
      return Promise.resolve('en');
    }
    return loadLocale(wanted).then(function (ok) {
      if (ok) {
        current = wanted;
        dir = languageInfo(wanted).dir;
      } else {
        current = 'en';
        dir = 'ltr';
      }
      applyDocumentLanguage();
      return current;
    });
  }

  function pluralCategory(lang, count) {
    try {
      if (!pluralRules[lang]) {
        pluralRules[lang] = new Intl.PluralRules(lang);
      }
      return pluralRules[lang].select(count);
    } catch (err) {
      return count === 1 ? 'one' : 'other';
    }
  }

  function format(template, params) {
    if (typeof template !== 'string') {
      return '';
    }
    if (!params) {
      return template;
    }
    return template.replace(/\{(\w+)\}/g, function (match, name) {
      if (Object.prototype.hasOwnProperty.call(params, name) && params[name] !== undefined && params[name] !== null) {
        return String(params[name]);
      }
      return match;
    });
  }

  function lookup(dict, lang, key, params) {
    if (!dict || !Object.prototype.hasOwnProperty.call(dict, key)) {
      return null;
    }
    var value = dict[key];
    if (typeof value === 'string') {
      return value === '' ? null : value;
    }
    if (value && typeof value === 'object') {
      var count = params && typeof params.count === 'number' ? params.count : 0;
      var category = pluralCategory(lang, count);
      var text = value[category];
      if (typeof text !== 'string' || text === '') {
        text = value.other;
      }
      if (typeof text === 'string' && text !== '') {
        return text;
      }
    }
    return null;
  }

  function t(key, params) {
    var text = lookup(data[current], current, key, params);
    if (text === null && current !== 'en') {
      text = lookup(data.en, 'en', key, params);
    }
    if (text === null) {
      text = key;
    }
    return format(text, params);
  }

  function makeFormatter(options, cache) {
    return function (value) {
      var lang = current;
      try {
        if (!cache[lang + JSON.stringify(options)]) {
          cache[lang + JSON.stringify(options)] = new Intl.NumberFormat(lang, options);
        }
        return cache[lang + JSON.stringify(options)].format(value);
      } catch (err) {
        return String(value);
      }
    };
  }

  var moneyCache = {};
  var priceCache = {};
  var numberCache = {};
  var formatMoney = makeFormatter({ style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2 }, moneyCache);
  var formatPrice = makeFormatter({ style: 'currency', currency: 'EUR', minimumFractionDigits: 3, maximumFractionDigits: 3 }, priceCache);
  var formatNumber = makeFormatter({ maximumFractionDigits: 2 }, numberCache);

  function formatDate(value) {
    try {
      return new Intl.DateTimeFormat(current, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(value));
    } catch (err) {
      return new Date(value).toLocaleDateString();
    }
  }

  var api = {
    LANGUAGES: LANGUAGES,
    isSupported: isSupported,
    resolveLanguage: resolveLanguage,
    registerLocale: registerLocale,
    setLanguage: setLanguage,
    getLanguage: function () { return current; },
    getDir: function () { return dir; },
    t: t,
    formatMoney: formatMoney,
    formatPrice: formatPrice,
    formatNumber: formatNumber,
    formatDate: formatDate,
    languageName: function (code) { return languageInfo(code).name; }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SM = root.SM || {};
  root.SM.I18n = api;
})(typeof window !== 'undefined' ? window : globalThis);

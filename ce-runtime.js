/* DOL 作弊扩展 2.0 - 运行时辅助库 (scriptFileList) */
(function () {
	"use strict";

	const NPC_CN_FALLBACK = {
		Avery: "艾弗里",
		Bailey: "贝利",
		Briar: "布莱尔",
		Charlie: "查理",
		Darryl: "达里尔",
		Doren: "多伦",
		Eden: "伊甸",
		Gwylan: "格威岚",
		Harper: "哈珀",
		Jordan: "约旦",
		Kylar: "凯拉尔",
		Landry: "兰德里",
		Leighton: "礼顿",
		Mason: "梅森",
		Morgan: "摩根",
		River: "瑞沃",
		Robin: "罗宾",
		Sam: "萨姆",
		Sirris: "西里斯",
		Whitney: "惠特尼",
		Winter: "温特",
		Niki: "尼奇",
		Quinn: "奎恩",
		Remy: "雷米",
		Alex: "艾利克斯",
		Wren: "伦恩",
		Sydney: "悉尼",
		Taylor: "泰勒",
		Casey: "凯西",
		"Ivory Wraith": "象牙怨灵",
		"Black Wolf": "黑狼",
		"Great Hawk": "巨鹰",
		Zephyr: "泽菲尔",
	};

	function getV() {
		return typeof V !== "undefined" ? V : window.SugarCube && window.SugarCube.State && window.SugarCube.State.variables;
	}

	const CE = {
		version: "2.0.0",

		ensureInit() {
			const vars = getV();
			if (!vars) return;
			if (vars.swich === undefined) vars.swich = 0;
			if (vars.HP_AP_display_swich === undefined) vars.HP_AP_display_swich = 0;
			if (vars.damage === undefined || isNaN(Number(vars.damage))) vars.damage = 1;
			if (vars.painfix === undefined || isNaN(Number(vars.painfix))) vars.painfix = 1;
			if (vars.painfixset === undefined || isNaN(Number(vars.painfixset))) vars.painfixset = Math.round((1 - vars.painfix) * 100);
			if (vars.black_storeswich === undefined) vars.black_storeswich = 0;
			if (vars.black_store_FIX_MIN === undefined) vars.black_store_FIX_MIN = 11;
			if (vars.black_store_FIX_MAX === undefined) vars.black_store_FIX_MAX = 30;
			if (vars.stall_cost_FIX === undefined) vars.stall_cost_FIX = 1;
			if (vars.dance_reward_swich === undefined) vars.dance_reward_swich = 0;
			if (vars.dancetip_FIX === undefined) vars.dancetip_FIX = 1;
			if (vars.brothel_basement_swich === undefined) vars.brothel_basement_swich = 0;
			if (vars.brothel_basement_price_FIX === undefined) vars.brothel_basement_price_FIX = 1;
			if (vars.study_hard === undefined) vars.study_hard = 0;
			if (vars.bigest_wardrobe_swich === undefined) vars.bigest_wardrobe_swich = 0;
			if (vars.bigest_wardrobe_fix === undefined) vars.bigest_wardrobe_fix = (vars.wardrobe && vars.wardrobe.space) || 40;
			if (vars.milk_releasedswich === undefined) vars.milk_releasedswich = 0;
			if (vars.milk_releasedFIX === undefined) vars.milk_releasedFIX = 0;
			if (vars.milk_releasedFIX_MIN === undefined) vars.milk_releasedFIX_MIN = 0;
			if (vars.milk_releasedFIX_MAX === undefined) vars.milk_releasedFIX_MAX = 0;
			if (vars.ce_fishing_easy === undefined) vars.ce_fishing_easy = 0;
			if (vars.ce_wardrobe_all === undefined) vars.ce_wardrobe_all = 1;
			if (vars.ce_last_spell_msg === undefined) vars.ce_last_spell_msg = "";
		},

		toNum(val, fallback) {
			const n = Number(val);
			return Number.isFinite(n) ? n : fallback;
		},

		/* 言灵执行器：支持 Twine 宏 (<<...>>) 以及 JS 表达式 ($var 自动映射到 V.var) */
		runSpell(rawCode) {
			const vars = getV();
			const code = (rawCode || "").trim();
			if (!code) {
				if (vars) vars.ce_last_spell_msg = "请输入言灵代码";
				return false;
			}
			try {
				if (code.includes("<<") && code.includes(">>")) {
					const frag = document.createDocumentFragment();
					new Wikifier(frag, code);
					const text = (frag.textContent || "").trim();
					if (vars) vars.ce_last_spell_msg = text ? "已执行: " + text : "言灵宏已执行";
					return true;
				}
				// 将独立 $identifier 转为 V.identifier（保留字符串外常见写法）
				const jsCode = code.replace(/(?<![\w.])\$([A-Za-z_]\w*)/g, "V.$1");
				const fn = new Function("V", "T", "C", "Time", "Weather", "Skin", "Furniture", "setup", "State", jsCode);
				const res = fn(
					vars,
					typeof T !== "undefined" ? T : {},
					typeof C !== "undefined" ? C : {},
					typeof Time !== "undefined" ? Time : {},
					typeof Weather !== "undefined" ? Weather : {},
					typeof Skin !== "undefined" ? Skin : {},
					typeof Furniture !== "undefined" ? Furniture : {},
					typeof setup !== "undefined" ? setup : {},
					typeof State !== "undefined" ? State : {}
				);
				if (vars) vars.ce_last_spell_msg = res !== undefined ? "结果: " + String(res) : "JS言灵已执行";
				return true;
			} catch (err) {
				console.error("[CheatExtend] runSpell error:", err);
				if (vars) vars.ce_last_spell_msg = "执行失败: " + (err && err.message ? err.message : String(err));
				return false;
			}
		},

		/* 时间安全跳转（修复 24 点问题） */
		setTime(hour, minute) {
			if (typeof Time === "undefined" || typeof Time.setTime !== "function") return;
			const h = Math.max(0, Math.min(23, Number(hour) || 0));
			const m = Math.max(0, Math.min(59, Number(minute) || 0));
			Time.setTime(h, m);
		},

		/* 成就锁一键解除 */
		unlockFeats() {
			const vars = getV();
			if (!vars) return;
			if (!vars.feats) vars.feats = {};
			vars.feats.locked = false;
			vars.feats.soft = false;
			vars.feats.pregnancyLocked = false;
			vars.debug = 0;
		},

		/* 状态全恢复 */
		fullRestore() {
			const vars = getV();
			if (!vars) return;
			vars.pain = 0;
			vars.arousal = 0;
			vars.tiredness = 0;
			vars.stress = 0;
			vars.trauma = 0;
			vars.control = vars.controlmax || 1000;
			vars.drunk = 0;
			vars.drugged = 0;
			vars.hallucinogen = 0;
			if (typeof Weather !== "undefined" && Weather.BodyTemperature && typeof Weather.BodyTemperature.set === "function") {
				try {
					Weather.BodyTemperature.set(37);
				} catch (e) {}
			}
		},

		/* 衣服烘干与加固 */
		dryClothes() {
			const vars = getV();
			if (!vars) return;
			vars.upperwet = 0;
			vars.lowerwet = 0;
			vars.underlowerwet = 0;
			vars.underupperwet = 0;
		},

		reinforceClothes(amount) {
			const vars = getV();
			if (!vars || !vars.worn) return;
			const add = amount || 1000;
			["over_upper", "over_lower", "upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "legs", "feet"].forEach(slot => {
				if (vars.worn[slot] && typeof vars.worn[slot].integrity === "number" && vars.worn[slot].name !== "naked") {
					vars.worn[slot].integrity += add;
				}
			});
		},

		/* 恢复全童真 */
		restoreAllVirginity() {
			const vars = getV();
			if (!vars || !vars.player || !vars.player.virginity) return;
			const v = vars.player.virginity;
			v.vaginal = true;
			v.penile = true;
			v.anal = true;
			v.oral = true;
			v.handholding = true;
			v.kiss = true;
		},

		/* 衣柜容量设置（兼容 0.5.12 多地点衣柜 V.wardrobes） */
		getDefaultWardrobeSpace() {
			try {
				if (typeof Furniture !== "undefined" && typeof Furniture.get === "function") {
					const fw = Furniture.get("wardrobe");
					if (fw && Array.isArray(fw.type)) {
						if (fw.type.includes("organiser") || fw.type.includes("organised")) return 40;
						if (fw.type.includes("spacious")) return 30;
					}
				}
			} catch (e) {}
			return 20;
		},

		applyWardrobeSpace(space, allLocations) {
			const vars = getV();
			if (!vars) return;
			const val = Math.max(20, Math.min(32768, Math.floor(Number(space) || 40)));
			if (vars.wardrobe && typeof vars.wardrobe === "object") {
				vars.wardrobe.space = val;
			}
			if (allLocations && vars.wardrobes && typeof vars.wardrobes === "object") {
				Object.keys(vars.wardrobes).forEach(k => {
					const w = vars.wardrobes[k];
					if (w && typeof w === "object" && typeof w.space === "number") {
						w.space = val;
					}
				});
			}
		},

		resetWardrobeSpace() {
			const vars = getV();
			if (!vars) return;
			const def = CE.getDefaultWardrobeSpace();
			vars.bigest_wardrobe_swich = 0;
			vars.bigest_wardrobe_fix = def;
			if (vars.wardrobe && typeof vars.wardrobe === "object") {
				vars.wardrobe.space = def;
			}
			if (vars.wardrobes && vars.wardrobes.wardrobe) {
				vars.wardrobes.wardrobe.space = def;
			}
		},

		/* 肤色晒黑/变白（适配 0.5.12 Skin 系统） */
		adjustTan(delta) {
			const vars = getV();
			try {
				if (typeof Skin !== "undefined" && Skin.tanningLayers && typeof Skin.tanningLayers.set === "function") {
					const cur = typeof Skin.totalTan === "number" ? Skin.totalTan : 0;
					const next = Math.max(0, Math.min(100, cur + delta));
					Skin.tanningLayers.set(next);
					if (typeof Skin.recache === "function") Skin.recache();
					return;
				}
			} catch (e) {
				console.warn("[CheatExtend] Skin.tanningLayers fallback:", e);
			}
			// 回退直接操作 player.skin.layers
			if (vars && vars.player && vars.player.skin && Array.isArray(vars.player.skin.layers)) {
				vars.player.skin.layers.forEach(l => {
					if (typeof l.value === "number") {
						l.value = Math.max(0, Math.min(100, l.value + delta));
					}
				});
				if (typeof Skin !== "undefined" && typeof Skin.recache === "function") Skin.recache();
			}
		},

		/* 天气与体温（0.5.12 Weather 系统） */
		setWeather(type) {
			try {
				if (typeof Weather !== "undefined" && typeof Weather.set === "function") {
					Weather.set(type, true, 6 * 60);
				}
			} catch (e) {
				console.error("[CheatExtend] setWeather error:", e);
			}
		},

		clearFog() {
			try {
				if (typeof Weather !== "undefined" && Weather.FogGeneration && typeof Weather.FogGeneration.setFog === "function") {
					Weather.FogGeneration.setFog(0);
				}
			} catch (e) {}
		},

		/* 耳史莱姆完全控制（0.5.12 $earSlime 系统） */
		earSlimeZeroCorruption() {
			const vars = getV();
			if (!vars) return;
			if (vars.earSlime) {
				vars.earSlime.corruption = 0;
				vars.earSlime.startedThreats = false;
			}
			vars.corruption_slime = 0;
		},

		earSlimeClearConstraints() {
			const vars = getV();
			if (!vars || !vars.earSlime) return;
			vars.earSlime.event = "";
			vars.earSlime.eventTimer = 0;
			vars.earSlime.forcedCommando = 0;
			vars.earSlime.forcedDressing = { type: "none", days: 0 };
			vars.earSlime.noSleep = 0;
			vars.earSlime.defyCooldown = 0;
		},

		earSlimeResetAll() {
			const vars = getV();
			if (!vars) return;
			CE.earSlimeZeroCorruption();
			CE.earSlimeClearConstraints();
			if (vars.earSlime) {
				vars.earSlime.growth = 0;
				vars.earSlime.focus = "none";
			}
		},

		/* 钓鱼系统扩展（0.5.12 Fishing） */
		addAllBait(amount) {
			const vars = getV();
			if (!vars || typeof setup === "undefined" || !setup.foodstuff) return 0;
			const add = amount || 50;
			if (!vars.foodstuff) vars.foodstuff = {};
			let count = 0;
			Object.keys(setup.foodstuff).forEach(key => {
				if (setup.foodstuff[key] && setup.foodstuff[key].is_fishing_bait === true) {
					if (!vars.foodstuff[key]) vars.foodstuff[key] = { amount: 0 };
					vars.foodstuff[key].amount = (vars.foodstuff[key].amount || 0) + add;
					count++;
				}
			});
			return count;
		},

		discoverAllFishing() {
			try {
				if (typeof window.debugDiscoverAllFishing === "function") {
					window.debugDiscoverAllFishing();
				}
			} catch (e) {
				console.error("[CheatExtend] discoverAllFishing error:", e);
			}
		},

		/* 农场与食材系统扩展（0.5.12 Foodstuff & Plots） */
		instaGrowAllPlots() {
			const vars = getV();
			if (!vars || !vars.plots) return 0;
			let count = 0;
			Object.keys(vars.plots).forEach(loc => {
				if (Array.isArray(vars.plots[loc])) {
					vars.plots[loc].forEach(plot => {
						if (plot && plot.stage > 0 && plot.stage < 5) {
							plot.stage = 5;
							count++;
						}
					});
				}
			});
			return count;
		},

		addAllFoodstuff(amount) {
			const vars = getV();
			if (!vars || typeof setup === "undefined" || !setup.foodstuff) return 0;
			const add = amount || 50;
			if (!vars.foodstuff) vars.foodstuff = {};
			let count = 0;
			Object.keys(setup.foodstuff).forEach(key => {
				if (!vars.foodstuff[key]) vars.foodstuff[key] = { amount: 0 };
				vars.foodstuff[key].amount = (vars.foodstuff[key].amount || 0) + add;
				count++;
			});
			return count;
		},

		/* 技能一键拉满 */
		maxSchoolSkills() {
			const vars = getV();
			if (!vars) return;
			vars.science = 1000;
			vars.maths = 1000;
			vars.english = 1000;
			vars.history = 1000;
			vars.sciencetrait = 4;
			vars.mathstrait = 4;
			vars.englishtrait = 4;
			vars.historytrait = 4;
			vars.science_exam = 120;
			vars.maths_exam = 120;
			vars.english_exam = 120;
			vars.history_exam = 120;
		},

		maxLifeSkills() {
			const vars = getV();
			if (!vars) return;
			vars.physique = vars.physiquemax || 16000;
			vars.willpower = vars.willpowermax || 1000;
			vars.athletics = 1000;
			vars.swimmingskill = 1000;
			vars.danceskill = 1000;
			vars.tending = 1000;
			vars.housekeeping = 1000;
			vars.seductionskill = 1000;
			vars.skulduggery = 1000;
			vars.handskill = 1000;
			vars.oralskill = 1000;
			vars.vaginalskill = 1000;
			vars.penileskill = 1000;
			vars.analskill = 1000;
			vars.chestskill = 1000;
			vars.bottomskill = 1000;
			vars.thighskill = 1000;
			vars.feetskill = 1000;
			if (typeof vars.fishingskill === "number") vars.fishingskill = 1000;
		},

		/* 贝利房租管理 */
		clearBaileyRent() {
			const vars = getV();
			if (!vars) return;
			vars.rentmoney = 0;
			vars.baileydefeatedchain = (vars.baileydefeatedchain || 0);
		},

		delayBaileyRent(days) {
			const vars = getV();
			if (!vars) return;
			vars.renttime = (vars.renttime || 0) + (days || 7);
		},

		/* 任意命名 NPC 中文名称与安全操作 */
		npcLabel(name) {
			if (typeof setup !== "undefined" && typeof setup.NPC_CN_NAME === "function") {
				try {
					return setup.NPC_CN_NAME(name);
				} catch (e) {}
			}
			return NPC_CN_FALLBACK[name] || name;
		},

		getNpcSelectMap() {
			const vars = getV();
			const map = {};
			const list = (vars && Array.isArray(vars.NPCNameList)) ? vars.NPCNameList : Object.keys(NPC_CN_FALLBACK);
			list.forEach(name => {
				map[CE.npcLabel(name) + " (" + name + ")"] = name;
			});
			return map;
		},

		adjustNpc(name, prop, delta, minVal, maxVal) {
			if (typeof C === "undefined" || !C.npc || !C.npc[name]) return;
			const npc = C.npc[name];
			const cur = typeof npc[prop] === "number" ? npc[prop] : 0;
			let next = cur + delta;
			if (typeof minVal === "number") next = Math.max(minVal, next);
			if (typeof maxVal === "number") next = Math.min(maxVal, next);
			npc[prop] = next;
		},
	};

	window.CE = CE;

	/* Hook 钓鱼小游戏：开启轻松钓鱼模式后一拉必中、不断线、不疲劳 */
	function installFishingHook() {
		if (typeof window.fishingMinigameResolveTurn === "function" && !window.fishingMinigameResolveTurn._ceHooked) {
			const orig = window.fishingMinigameResolveTurn;
			const wrapped = function (playerAction) {
				const vars = getV();
				if (vars && vars.ce_fishing_easy === 1 && vars.fishingMinigame) {
					vars.athleticsSuccess = 1;
					vars.fishingMinigame.armFatigue = 0;
					vars.fishingMinigame.lineTension = 0;
					vars.fishingMinigame.fishEscapeTimer = Math.max(vars.fishingMinigame.fishEscapeTimer || 10, 10);
					if (playerAction === "reel") {
						vars.fishingMinigame.fishDistance = 0;
						vars.fishingMinigame.fishAction = "idle";
					}
				}
				const ret = orig.apply(this, arguments);
				if (vars && vars.ce_fishing_easy === 1 && vars.fishingMinigame) {
					vars.fishingMinigame.armFatigue = 0;
					vars.fishingMinigame.lineTension = 0;
					if (playerAction === "reel") {
						vars.fishingMinigame.fishDistance = 0;
					}
				}
				return ret;
			};
			wrapped._ceHooked = true;
			window.fishingMinigameResolveTurn = wrapped;
		}
	}

	/* 每次切换段落时确保衣柜自定义容量不被家具更新重置，并安装钓鱼钩子 */
	if (typeof jQuery !== "undefined") {
		jQuery(document).on(":storyready", function () {
			installFishingHook();
		});
		jQuery(document).on(":passagestart", function () {
			installFishingHook();
			const vars = getV();
			if (vars && vars.bigest_wardrobe_swich === 1 && vars.bigest_wardrobe_fix > 0) {
				CE.applyWardrobeSpace(vars.bigest_wardrobe_fix, vars.ce_wardrobe_all !== 0);
			}
		});
	}
})();

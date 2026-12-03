/* DOL 作弊扩展 2.0 - ModLoader 补丁注入器 (scriptFileList_inject_early)
 * 不依赖 TweeReplacer / ReplacePatcher，不依赖汉化文本，全部基于 SugarCube 宏与代码结构定位。
 * 每个补丁均做单条异常隔离与 NaN 安全防护，单条未命中不影响其余功能。
 */
(function () {
	"use strict";

	const MOD_NAME = "CheatExtend";
	const ADDON_NAME = "CheatExtendPatcher";

	function applyPatch(sc, passageName, label, pattern, replacement) {
		try {
			const p = sc.passageDataItems.map.get(passageName);
			if (!p) {
				console.warn(`[${MOD_NAME}] Passage not found: ${passageName} (${label})`);
				return { ok: false, passage: passageName, label, reason: "passage-not-found" };
			}
			const before = p.content;
			const after = before.replace(pattern, replacement);
			if (after === before) {
				console.warn(`[${MOD_NAME}] Pattern not matched in "${passageName}" (${label})`);
				return { ok: false, passage: passageName, label, reason: "pattern-not-matched" };
			}
			p.content = after;
			console.log(`[${MOD_NAME}] Patched "${passageName}" (${label})`);
			return { ok: true, passage: passageName, label };
		} catch (err) {
			console.error(`[${MOD_NAME}] Patch error in "${passageName}" (${label}):`, err);
			return { ok: false, passage: passageName, label, reason: err && err.message ? err.message : String(err) };
		}
	}

	function runAllPatches() {
		const gUtils = window.modUtils;
		const gSC2DataManager = window.modSC2DataManager;
		if (!gUtils || !gSC2DataManager) {
			console.error(`[${MOD_NAME}] modUtils or modSC2DataManager unavailable.`);
			window.__CE_PATCH_SUMMARY = { ok: 0, total: 0, failed: ["ModLoader API unavailable"], details: [] };
			return;
		}

		const scOld = gSC2DataManager.getSC2DataInfoAfterPatch();
		const sc = scOld.cloneSC2DataInfo();

		let ok = 0;
		let total = 0;
		const failed = [];
		const details = [];
		const patch = (passageName, label, pattern, replacement) => {
			total++;
			const res = applyPatch(sc, passageName, label, pattern, replacement);
			details.push(res);
			if (res.ok) ok++;
			else failed.push(`${passageName}:${label}`);
		};

		// 1. 强制显示侧边栏入口按钮（无需开启原版作弊开关，保留成就），并改名为「作弊扩展」
		patch(
			"StoryCaption",
			"force-cheats-button",
			/<<if\s+\$dancing\s+is\s+0\s+and\s+\$combat\s+is\s+0\s+and\s+\$passage\s+isnot\s+"Start2"\s+and\s+(?:\$cheatsEnabled\s+is\s+true|\$cheatdisable\s+is\s+"f")\s+or\s+\$debug\s+is\s+1>>(\s*)<<button\s+[^>]+>>/,
			'<<if $dancing is 0 and $combat is 0 and $passage isnot "Start2" or $debug is 1>>$1<<button 作弊扩展>>'
		);

		// 2. 侧边栏快捷功能 / 快捷传送 / 即时言灵（放在作弊扩展按钮正下方，手机与桌面双端可见）
		patch(
			"StoryCaption",
			"sidebar-quick-panel",
			/(<<overlayReplace\s+"cheats">>[\s\S]*?<<\/if>>\s*<\/div>)/,
			"$1\n\t\t\t<<ce_sidebar_quick>>"
		);

		// 3. 在作弊弹窗标题栏新增独立的「扩展」分页
		patch(
			"overlayReplace",
			"cheats-extend-tab",
			/(<<replace\s+#cheatsShown>><<cheats-other>><<\/replace>>[\s\S]*?<<\/button>>)/,
			'$1\n\t\t<<button "扩展">>\n\t\t\t<<toggleTab>>\n\t\t\t<<replace #cheatsShown>><<cheats-extend>><</replace>>\n\t\t\t<<run $("#customOverlayContent").scrollTop(0);>>\n\t\t<</button>>'
		);

		// 4. 在原版「传送」分页补充额外地点
		patch(
			"Cheats",
			"teleport-extra-locations",
			/(<<farmicon\s+"barn">><<link\s+\[\[[^\]]*\|Farmland\]\]>><<cheats-teleport-function>><<\/link>>\s*<br>)/,
			"$1\n\t\t\t\t<<ce_teleport_extra>>"
		);

		// 5. 在原版「其它 -> 时间与天气」前置时空穿越
		patch(
			"Cheats",
			"time-travel-section",
			/(<<link\s+\[\[15[^\]]*\|\$passage\]\]>><<pass\s+15>><<\/link>>)/,
			"<<ce_time_travel>>\n\t\t\t$1"
		);

		// 6. 在家学习：激活书桌选项 + 注入学习链接
		patch(
			"Widgets",
			"desk-study-condition",
			/(<<if\s+_projectOptions\s*\|\|\s*_playOptions\s*\|\|\s*_bookOptions)/,
			"$1 || $study_hard is 1"
		);
		patch(
			"Widgets",
			"desk-study-links",
			/(<<homeStudyOptions>>)/,
			"$1\n\t\t\t<<ce_bedroom_study_links>>"
		);

		// 7. 疼痛衰减（兼容新版 / _clothesMod + NaN 安全防护）
		patch(
			"Widgets",
			"pain-reduction",
			/<<set\s+\$pain\s*\+=\s*\(_violence\s*\*\s*_painMod\s*\*\s*\(1\s*-\s*\(\$masochism\s*\/\s*1200\)\)\s*\*\s*\(1\s*-\s*\(\$sciencetrait\s*\/\s*10\)\)([^)]*)\)>>/g,
			"<<set $pain += (_violence * _painMod * (1 - ($masochism / 1200)) * (1 - ($sciencetrait / 10))$1) * (Number.isFinite(Number($painfix)) ? Number($painfix) : 1)>>"
		);

		// 8. 伤害加倍（NaN 安全防护）
		patch(
			"Widgets",
			"damage-multiplier",
			/<<set\s+_thedamage\s+to\s+\(2\s*\*\s*_defiance\s*\*\s*\(\$physique\s*\/\s*4000\)\)>>/,
			"<<set _thedamage to (2 * _defiance * ($physique / 4000) * (Number.isFinite(Number($damage)) && Number($damage) >= 0 ? Number($damage) : 1))>>"
		);

		// 9. 战斗状态显示 CSD (HP & AP)
		patch(
			"Widgets State Man",
			"csd-hp-display",
			/(<<combatcontrol\s+15>><<def\s+10>>\s*<<\/if>>)/,
			"$1\n\t\t\t<<ce_csd_hp>>"
		);
		patch(
			"Widgets State Man",
			"csd-ap-display",
			/(<<if\s+\$enemyanger\s+gte\s+\$enemyangermax>>)/,
			"<<ce_csd_ap>>\n\t\t\t$1"
		);

		// 10. 黑心商店（适配 0.5.12 stall_update 统一摆摊逻辑）
		patch(
			"Widgets Market",
			"stall-cheat-hook",
			/(<<set\s+\$stall_cost\s+to\s+Math\.round\(clone\(setup\.foodstuff\[\$stall_foodstuff\]\.shop\.sell_price\)\)>>)/,
			"$1\n\t<<ce_stall_hook>>"
		);

		// 11. 跳舞报酬加倍
		patch(
			"Widgets Dance Audience",
			"dance-tip-multiplier",
			/(<<set\s+\$dancetip\s*\*=\s*1\s*\+\s*\(\$mathstrait\s*\/\s*4\)>>)/,
			"$1\n\t\t\t\t<<ce_dance_hook>>"
		);

		// 12. 寻欢洞报酬加倍
		patch(
			"Brothel Basement Sex Finish",
			"gloryhole-price-multiplier",
			/(<<ejaculation>><<set\s+\$gloryholestat\s*\+=\s*1>><<set\s+\$prostitutionstat\s*\+=\s*1>>)/,
			"$1\n\t<<ce_gloryhole_hook>>"
		);

		// 13. 大量挤奶模式（适配新版 _milk_released 变量名）
		patch(
			"Widgets Orgasm",
			"breastfeed-milk-hook",
			/(<<widget\s+"breastfeed">>\s*<<set\s+\$?_milk_released\s+to\s+random\(10,\s*50\)>>)/,
			"$1\n\t<<ce_milk_hook>>"
		);

		// 14. 成就界面 Bug 防护：开启成就保护时，即使开启过 Debug 或原版作弊仍提示可获取成就
		patch(
			"FeatsUI",
			"feats-ui-locked-bypass",
			/<<if\s+\$feats\.locked>>/,
			"<<if $feats.locked and $ce_feat_bypass isnot 1>>"
		);
		patch(
			"FeatsUI",
			"feats-ui-debug-bypass",
			/<<elseif\s+\$debug\s+is\s+1>>/,
			"<<elseif $debug is 1 and $ce_feat_bypass isnot 1>>"
		);

		// 15. 原地开干防卡死/防传送 Bug：结束后返回原先所在场景并恢复 location/outside 状态
		patch(
			"Temple Confess Self End Alone",
			"orgy-safe-return",
			/<<link\s+\[\[[^\]|]+\|Temple\]\]>><<endconfessionself>><<\/link>>/,
			'<<if $ce_orgy_return and $ce_orgy_return.passage>><<set _ceOrgyBack to $ce_orgy_return.passage>><<link [[返回原场景|_ceOrgyBack]]>><<endconfessionself>><<run CE.restoreOrgyReturn()>><</link>><<else>><<link [[离开|Temple]]>><<endconfessionself>><</link>><</if>>'
		);

		sc.passageDataItems.back2Array();
		gUtils.replaceFollowSC2DataInfo(sc, scOld);
		sc.clean();
		scOld.clean();

		console.log(`[${MOD_NAME}] Patch summary: ${ok}/${total} applied successfully.`);
		window.__CE_PATCH_SUMMARY = { ok, total, failed, details };
	}

	if (window.modSC2DataManager && window.modSC2DataManager.getAddonPluginManager) {
		window.modSC2DataManager.getAddonPluginManager().registerAddonPlugin(
			MOD_NAME,
			ADDON_NAME,
			{
				registerMod: async () => {},
				afterPatchModToGame: async () => {
					runAllPatches();
				},
			}
		);
	} else {
		console.error(`[${MOD_NAME}] ModLoader AddonPluginManager not found.`);
	}
})();

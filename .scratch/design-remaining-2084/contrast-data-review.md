# Contrast AFTER2120 — независимый data review

**113 approved getter checks PASS; полная инвариантность scope FAIL. Visual acceptance PENDING.** Read-only offline review; не AA-certificate и не новый полный аудит.

Источник [contrast-after-paints.json](<contrast-after-paints.json>), file `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, before2084→after2120, capture `2026-11-17T17:49:48.102Z`. План [proposed-contrast-plan.json](<proposed-contrast-plan.json>), SHA `0c747501038fe2ed8547eb0592a031cc837d7128aae71cbd23054313f7f5d126` и approvals проверены.

## Findings — severity-ranked

### High, needs-review: геометрия — полный strictBBoxFAIL сохраняется

139exactgeometryfields на120IDs;97geometryIDs вне113.61width=22declared+39undeclared; последние20text(исходныйauto-width) и19boards(currentautosizing). Heightdelta0. Доступныеbasictext/fonts unchanged, но20дополнительныхtext неимеютpairedafterparagraph/richproofв79записях. Nativeпересчётправдоподобен, но недоказаннастолько, чтобыобъявитьвесьостатокpolicyPASS.

22declaredwidth и7flow имеютнеизменныеrichstyle/paragraph/growType иcommon2066child/padding/margins/sizing. Остаются109дополнительныхgeometry-fields плюсотдельныйcomponent-local/globalслучай. Не применятьepsilon и неиспользоватьполитикукакblanketfixedgeometrywaiver.

Дополнительно SelectHover wrapper subtree X−1, ане толькоSelectError. SelectLongLabelauto-board≈318→317; последующиеsiblingsимеютформуrowflowсдвига. Этообъяснимаягипотеза, недоказанныйфактбезавторскихизменений. Все139точныхдельтниже.

Impact/fix: lead классифицируетостаток, получаетнедостающиеparagraph/richдоказательстваиPNG. Confidence high-deltas; native-vs-authoredcauseнеподтверждён.

### Medium, resolved trace:113 direct +2 inherited copies =115 actual paint IDs

Первоначальный full2707 check обнаружил два paint/binding эффекта вне direct `allDirectPaintTargetIds`. Последующая независимая сверка capturedcomponentID/catalogmain/exactchildIndexPath[1] подтвердила соответствие одобренным source masters. Это предусмотренное наблюдаемое inheritance, **не две дополнительные direct mutation operations**. Фактический охват —115, direct scope остаётся113.

|ID|Name|Before paint/token|After paint/token|
|---|---|---|---|
|`644554f3-9c28-803f-8008-eb34f3b17a3f`|item-label|`#4176e6` / `dsh.color.action.primary`|`#295cc8` / `dsh.color.text.accent`|
|`e24280e9-9035-8039-8008-eab097232480`|label|`#4176e6` / `dsh.color.action.primary`|`#295cc8` / `learn.reference.activation.link`|

Resolution/fix: обе связи прослежены; declare115actual против113direct и сохранять protected guards. История первоначального off113 finding не удалена. Это не general propagation certificate и не снимает geometry/visual needs-review. Confidence high capturedtrace, безmutationexperiment.

## Проверки

|Check|Result|
|---|---|
|Plan hash / approvals|PASS|
|All2707IDs and providedfields compared|PASS-comparison-complete;389deltas|
|113approved paint/binding/noncolor paint getters|PASS|
|113direct vs115actual paint scope|PASS-distinction-traced;2inheritedcopies-not-directops|
|79richstyle/paragraph/rangeFills|PASS|
|62exact actualFG/exact-sourceBG ratios|PASS-scoped-solid-pairs;not-certificate|
|2707layoutChild/common2066flex fields|PASS-commonfields;7new-propertykinds baseline-unavailable|
|391defs/9creates/10updates/372unchanged/17arrays|PASS-canonical-structural-no-epsilon|
|TokenIDstability|PASS-partialpost-definition-to2120;2084IDs unavailable|
|15sets/activation and270assetidentities|PASS|
|3681protected project/range/paragraph|PASS|
|58768orderedIDs androotlists|PASS-lists;per-rowrootId-aftermap unavailable|
|22native widths and7flow proofs|PASS-data-policy-compatible;visualpending|
|Original globalcanvas bbox identity|FAIL-retained|
|1component-local fixedgeometry|PASS-local;not-globalPASS|
|Remaining109geometryfields|UNRESOLVED-notblanket-approved|
|PNGvisual acceptance|PENDING-lead|
|App/fullnewaudit/Penpot/browser/network|NOT-RUN-by-scope|

## Полнота и ограничения

2707IDs/всепредоставленныеобщиеполя:389rawtop-leveldifferences,259changedIDs,146вне113. Полныеbefore/afterвJSON, безtop-N. Counts:text97(толькоtextBounds),fills84,strokes31,tokens38,x66,y12,width61. Нетразличийcharacters/basicfontfields,parent/children,visibility/opacity,rotation,shadows,height.

97textBounds: fournull→computed. Этоизменениедоступностиизмерений, неавторскоготекста/шрифтов. Всеbasicfieldsпроверены;rich/paragraphполнота79пар.

Все2707layoutChild иимеющиесяисходные2066flexdir/gaps/padding exact. Семьвидовдополнительныхafterflexpropsнебыливbaselineprojection: unchangedнеclaim.

Protected:3681project/rangeFills/paragraph exact; ordered58768IDsиrootlists exact:Control56932+Archive1836. **Per-rowrootIdafterдлявсех58768непредоставлен**; identityсписковнеподменяетдоказательствонеизменностивсехrootIDmappings/paints.

391definitions=382+9creates,только10Lightupdates,372originaldefinitionsunchanged;17arrayvalues canonicalexact.15setnames/activationflags и270componentid/name/path/mainId exact. ExistingtokenIDsпровереныpartialpostdefinition→2120; original2084tokenIDsнесодержалисьвbaseline.

## Component-local vs globalcanvas

SelectError`e24280e9-9035-8039-8008-eab20d445b5a`: localx0/y40/w240/h20 exact;parentmain240×60 exact. Globalx4924→4923. **LocalPASS не превращаетglobalFAIL вPASS.** Wrapperсдвинулся;нуженleadflow/PNGassessment.

## Все62 actual RGBA contrasts

ActualopaqueFGafter противточногоoriginal `finding.groupKey[5]` RGBA; hexфона неокруглялся. sRGB0.04045,weights0.2126/0.7152/0.0722. Все62floatratio точноравныplan.expectedRatio ипорог4.5проверендоformat. Min4.850627419953983,max18.896452054380127. Staticdefinedcolourroles — неAAcertificate.

|ID|Name|Before|After exact float|Required|
|---|---|---:|---:|---:|
|`644554f3-9c28-803f-8008-eb10cb08790d`|course|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb10cb9e53f9`|module|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb10cc6e8b7d`|lesson|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb14ccf666c6`|item-label|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb191bb8f1dd`|item-label|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb1933ad15b0`|item-label|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb1df2af40e0`|validation-message|4.497629938189608|6.3197960542146285|4.5|
|`644554f3-9c28-803f-8008-eb52ad84bb11`|validation-message|4.497629938189608|6.3197960542146285|4.5|
|`e24280e9-9035-8039-8008-eab0b939a692`|validation-message|4.497629938189608|6.3197960542146285|4.5|
|`e24280e9-9035-8039-8008-eab16e6d6b57`|validation-message — owner|4.497629938189608|6.3197960542146285|4.5|
|`e24280e9-9035-8039-8008-eab20d445b5a`|validation-message|4.497629938189608|6.3197960542146285|4.5|
|`e24280e9-9035-8039-8008-eab33f3de14f`|error|4.497629938189608|6.3197960542146285|4.5|
|`644554f3-9c28-803f-8008-eb1e98e397f1`|Module link / hover|3.8112530268534566|5.463490433362893|4.5|
|`644554f3-9c28-803f-8008-eb113420a0d9`|preview-heading|4.052455132863376|5.809257400133964|4.5|
|`644554f3-9c28-803f-8008-eb1979d2835e`|breadcrumb-long-wrapped|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb1e98c47340`|Course link / default|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb1e9900544b`|Lesson link / focus|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb3dc560ea94`|tag-label|2.0921532920111003|4.966599137147514|4.5|
|`e24280e9-9035-8039-8008-eab0c2e3ef12`|string|3.2969524526217167|5.176169116103034|4.5|
|`644554f3-9c28-803f-8008-eb3dc7845690`|tag-label|3.750172732634952|5.375930882533149|4.5|
|`644554f3-9c28-803f-8008-eb157595dd57`|label|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb221519860e`|a / default|4.234920265946941|6.070824003558185|4.5|
|`e24280e9-9035-8039-8008-eaad7f68c241`|label|4.234920265946941|6.070824003558185|4.5|
|`e24280e9-9035-8039-8008-eaada5b1b3b8`|label|4.234920265946941|6.070824003558185|4.5|
|`e24280e9-9035-8039-8008-eaadd879ce40`|label|4.234920265946941|6.070824003558185|4.5|
|`e24280e9-9035-8039-8008-eaadf95d342c`|label|4.234920265946941|6.070824003558185|4.5|
|`644554f3-9c28-803f-8008-eb1de37ea7cb`|language|3.545923289489919|5.549422196980242|4.5|
|`644554f3-9c28-803f-8008-eb1df32b1e12`|language|3.545923289489919|5.549422196980242|4.5|
|`e24280e9-9035-8039-8008-eab05848bdaf`|line-numbers|3.545923289489919|5.549422196980242|4.5|
|`e24280e9-9035-8039-8008-eab14c362e24`|inline-code|3.550205862384692|5.55612448666397|4.5|
|`644554f3-9c28-803f-8008-eb22bc4d1552`|content|3.7055814087554437|18.896452054380127|4.5|
|`644554f3-9c28-803f-8008-eb297a8d594b`|label|3.7055814087554437|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb2bd22e26c8`|marker|3.7055814087554437|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb2bd2ac0070`|marker|3.7055814087554437|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb3dadfd06fc`|tag-label|3.7055814087554437|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb3dbc2c111a`|label|3.7055814087554437|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-ea915b00c348`|title|3.7055814087554437|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-ea92fccc5339`|title|3.7055814087554437|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eaad84d4c491`|h2|3.7055814087554437|18.896452054380127|4.5|
|`e24280e9-9035-8039-8008-eaad85259579`|p|3.7055814087554437|18.896452054380127|4.5|
|`e24280e9-9035-8039-8008-eaad85795381`|content|3.7055814087554437|18.896452054380127|4.5|
|`e24280e9-9035-8039-8008-eab0c25b1c9f`|keyword|4.4172056261271955|5.593112991597697|4.5|
|`644554f3-9c28-803f-8008-eb104617a043`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb112487f3d1`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb11504578f7`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb1151f9e7b1`|textarea-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb1ddd7721f2`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb1ebf5a2a5b`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb1f4263a115`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb1f5746f80f`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb2b4a5d3de0`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eaadb70c33d4`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eaade83b48f0`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eaae02f667a6`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eaae9e7f2cec`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eab0112c75f7`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eab028db42c4`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eab095d3a738`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eab0a7a47f95`|input-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`e24280e9-9035-8039-8008-eab14aa71673`|textarea-placeholder|1.2617277442227453|5.799289506181867|4.5|
|`644554f3-9c28-803f-8008-eb3dd3a76847`|tag-label|3.8152570608416885|5.360967187226447|4.5|
|`644554f3-9c28-803f-8008-eb3dd1bb3e70`|tag-label|1.9600104702513614|4.850627419953983|4.5|

## Все113 approved getter checks

82fill+31strokeColor;79text/24path/10rectangle. Все113цвета/binding/otherpaintmetadataточны.36approvedrebinds+77same-roleconsumers. Noncolorbindingsвсех2707неизменны, включая10×5restoredwidthbindings.

|ID|Property|Token|Color|Measured62?|
|---|---|---|---|---|
|`e24280e9-9035-8039-8008-eaadb70c33d4`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eaade83b48f0`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eaae02f667a6`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eab0112c75f7`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eab028db42c4`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eab095d3a738`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb1ddd7721f2`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb1de4bcf383`|fill|`learn.input.placeholder`|`#61666B` PASS|False|
|`e24280e9-9035-8039-8008-eab0a7a47f95`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eab14aa71673`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb104617a043`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eab1282d210c`|fill|`learn.input.placeholder`|`#61666B` PASS|False|
|`644554f3-9c28-803f-8008-eb1ebf5a2a5b`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eab0c25b1c9f`|fill|`learn.code-block.syntax.keyword`|`#BE245B` PASS|True|
|`e24280e9-9035-8039-8008-eab0c2e3ef12`|fill|`learn.code-block.syntax.string`|`#197A38` PASS|True|
|`644554f3-9c28-803f-8008-eb1562b74f36`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15697ada1b`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb156a4050ce`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15b505b4dc`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15c0d73f3b`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1575963333`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1575963334`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1575963335`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb157595dd57`|fill|`learn.reference.activation.link`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb157e402dac`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb157e402dad`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb157e402dae`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb157e402da8`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1581a7eaa6`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1581a7eaa7`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1581a7eaa8`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1581a7eaa2`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15b6088857`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15c1e7f7ac`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb156b3cfa4f`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1570b23988`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15713a0ef0`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15b731b05d`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15c2b1589d`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1589503249`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb158950324a`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1589503245`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb158cce9c91`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb158cce9c92`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb158cce508f`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb159441b988`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb159441b989`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb159441b984`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15b8236a4a`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15c3cbb8b7`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1597a4b0db`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1597a4d89e`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1597a4d89f`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb1597a4b0d7`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb159ce3648c`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb159ce3648d`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb159ce3648e`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb159ce36488`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15a0d4e439`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15a0d4e43a`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15a0d4e43b`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15a0d49ada`|fill|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15b94db2ba`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb15c47f5fb8`|strokeColor|`learn.reference.activation.link`|`#295CC8` PASS|False|
|`644554f3-9c28-803f-8008-eb3dadfd06fc`|fill|`learn.progress.tag.outline.fg`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb3dc560ea94`|fill|`learn.progress.tag.success.fg`|`#197A38` PASS|True|
|`644554f3-9c28-803f-8008-eb3dc7845690`|fill|`learn.progress.tag.info.fg`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb3dd1bb3e70`|fill|`learn.progress.tag.warning.fg`|`#956000` PASS|True|
|`644554f3-9c28-803f-8008-eb3dd3a76847`|fill|`learn.progress.tag.danger.fg`|`#C01010` PASS|True|
|`e24280e9-9035-8039-8008-eaae9e7f2cec`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb1122e9263e`|fill|`learn.input.placeholder`|`#61666B` PASS|False|
|`644554f3-9c28-803f-8008-eb112487f3d1`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb11504578f7`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb1151f9e7b1`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb1f4263a115`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb1f5746f80f`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb2b4a5d3de0`|fill|`learn.input.placeholder`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb10cb08790d`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb10cb9e53f9`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb10cc6e8b7d`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb14ccf666c6`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb191bb8f1dd`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb1933ad15b0`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb1df2af40e0`|fill|`dsh.color.text.error`|`#C01010` PASS|True|
|`644554f3-9c28-803f-8008-eb52ad84bb11`|fill|`dsh.color.text.error`|`#C01010` PASS|True|
|`e24280e9-9035-8039-8008-eab0b939a692`|fill|`dsh.color.text.error`|`#C01010` PASS|True|
|`e24280e9-9035-8039-8008-eab16e6d6b57`|fill|`dsh.color.text.error`|`#C01010` PASS|True|
|`e24280e9-9035-8039-8008-eab20d445b5a`|fill|`dsh.color.text.error`|`#C01010` PASS|True|
|`e24280e9-9035-8039-8008-eab33f3de14f`|fill|`dsh.color.text.error`|`#C01010` PASS|True|
|`644554f3-9c28-803f-8008-eb1e98e397f1`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb113420a0d9`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb1979d2835e`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb1e98c47340`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb1e9900544b`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb221519860e`|fill|`dsh.color.text.accent`|`#295CC8` PASS|True|
|`e24280e9-9035-8039-8008-eaad7f68c241`|fill|`learn.reference.activation.link`|`#295CC8` PASS|True|
|`e24280e9-9035-8039-8008-eaada5b1b3b8`|fill|`learn.reference.activation.link`|`#295CC8` PASS|True|
|`e24280e9-9035-8039-8008-eaadd879ce40`|fill|`learn.reference.activation.link`|`#295CC8` PASS|True|
|`e24280e9-9035-8039-8008-eaadf95d342c`|fill|`learn.reference.activation.link`|`#295CC8` PASS|True|
|`644554f3-9c28-803f-8008-eb1de37ea7cb`|fill|`dsh.color.text.secondary`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb1df32b1e12`|fill|`dsh.color.text.secondary`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eab05848bdaf`|fill|`dsh.color.text.secondary`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eab14c362e24`|fill|`dsh.color.text.secondary`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb22bc4d1552`|fill|`dsh.color.text.primary`|`#0F1115` PASS|True|
|`644554f3-9c28-803f-8008-eb297a8d594b`|fill|`learn.progress.tag.quiet.fg`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb2bd22e26c8`|fill|`dsh.color.text.secondary`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb2bd2ac0070`|fill|`dsh.color.text.secondary`|`#61666B` PASS|True|
|`644554f3-9c28-803f-8008-eb3dbc2c111a`|fill|`learn.progress.tag.quiet.fg`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-ea915b00c348`|fill|`dsh.color.text.secondary`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-ea92fccc5339`|fill|`dsh.color.text.secondary`|`#61666B` PASS|True|
|`e24280e9-9035-8039-8008-eaad84d4c491`|fill|`dsh.color.text.primary`|`#0F1115` PASS|True|
|`e24280e9-9035-8039-8008-eaad85259579`|fill|`dsh.color.text.primary`|`#0F1115` PASS|True|
|`e24280e9-9035-8039-8008-eaad85795381`|fill|`dsh.color.text.primary`|`#0F1115` PASS|True|

## Все139 exact geometry-field deltas

Никакиемалыедельтынеотброшеныtolerance. NOT-coveredозначаетнедостаточностьpolicyproof, неустановленнуюmanualmutation.

|ID|Name|Field|Before|After|Classification|In113?|
|---|---|---|---:|---:|---|---|
|`644554f3-9c28-803f-8008-eb1e0db7c0d6`|state-caption|width|88.99999904632568|88|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e0e0c53ad`|state-caption|width|110.99999904632568|110|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e0e5d67c3`|state-caption|width|107.99999737739563|107|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e0ef37383`|state-caption|width|126.00000202655792|125|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab1f91664d5`|sample-surface / Select LongLabel|width|317.9999816417694|317|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e0f7cc08b`|state-caption|width|138.99999976158142|138|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb4fe633fff9`|full-value context / static|width|293.9999978542328|293|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab20196ac4b`|sample-surface / Select Hover|x|4718|4717|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e0fcbfd10`|state-caption|width|92.00000536441803|91|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e0fcbfd10`|state-caption|x|4730|4729|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab201d36bc8`|Learn / Select / State=Hover, Value=Selected|x|4730|4729|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab201dbccb5`|Button / Variant=Outline, Size=Md, State=Hover|x|4730|4729|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab201dbccb6`|label|x|4744.5|4743.5|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab20cce4fe2`|sample-surface / Select Error|x|4912|4911|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e101af5e7`|state-caption|width|98.99999952316284|98|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e101af5e7`|state-caption|x|4923.999974489212|4923|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab20d056fcd`|Learn / Select / State=Error, Value=Unselected|x|4924|4923|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab20d2857cf`|Button / Variant=Outline, Size=Md, State=Default|x|4924|4923|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab20d2857d0`|label|x|4938.5|4937.5|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab20d445b5a`|validation-message|x|4924|4923|component-localPASS-globalFAIL-retained|True|
|`644554f3-9c28-803f-8008-eb1df9b10d61`|state-caption|width|110.99999904632568|110|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1df9b10d61`|state-caption|x|4035.999963760376|4036|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1dfa30750e`|state-caption|width|102.99999690055847|102|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eaad8d78fc27`|label|x|4406.4999668598175|4406.499997437|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1dc923b250`|label|x|4403.999925851822|4404|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1dfaa7bbe5`|state-caption|width|96.99999618530273|96|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eaada67f9a3c`|label|x|4762.500090837479|4762.499997437|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1dfb1f86e7`|state-caption|width|87.99951481819153|87|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e0545e5a4`|state-caption|width|120.00000703334808|119|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e19185058`|state-caption|width|150.99999904632568|150|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1e19185058`|state-caption|x|4747.999969482422|4748|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb2214306ee9`|label|x|4048.000082015991|4048|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb2214306ee8`|label|x|4048.000018119812|4048|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb2214306ee7`|label|x|4047.999917984009|4048|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0fd8cf0588`|caption / Control · выбран первый|x|8023.999821662903|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0fd932d4f9`|caption / Control · наведение|x|8024.000429153442|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0fd994d0e1`|caption / Control · фокус|x|8023.99956035614|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0feb0d431f`|caption / Tabs · выбран первый|x|8024.000515937805|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0feba375d5`|caption / Tabs · выбран второй|x|8023.999419212341|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0feca9395c`|caption / Tabs · фокус|x|8024.000471115112|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0fed0d01f6`|caption / Control · все опции недоступны|x|8023.999779701233|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0ff756dccd`|caption / Tabs · длинные названия|x|8023.9998207092285|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0ff7ee7f22`|caption / Learn · панель теории|x|8024.000726699829|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0ff8514255`|caption / Learn · панель практики|x|8023.999096870422|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb22a63adf9a`|label|x|8061.999845981598|8062.000000476837|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0ff8b4ab58`|caption / Control · широкие опции|x|8023.999821662903|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb0ff917cf13`|caption / Control · три опции / исследование|x|8024.000603675842|8024|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab2a09c1058`|label|x|8089.167600024322|8089.166666619209|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab2a13fe502`|label|x|8212.999842731588|8213.000000096046|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab2a1a1111d`|label|x|8338.333876082943|8338.333334407347|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab04040ef22`|Learn / ModalConfirmation / CancelConfirm|y|10106.999538898468|10107|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb14ee1790fe`|content|y|10106.999808311462|10107|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab0409f7f34`|header|y|10107.000180482864|10107|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab040b3ec53`|title|width|168.99999618530273|168|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab040b3ec53`|title|y|10130.99974155426|10130.999561071396|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb18e876b270`|close-control-28|y|10128.999727725983|10128.999547243118|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab041466a26`|close|y|10132.999532103539|10132.999351620674|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb28fceb09ed`|icon / close-outline-regular / 14|y|10135.999776124954|10135.99959564209|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb28fcec9f31`|base-background|y|10135.999776124954|10135.99959564209|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb28fcecff68`|svg-path|y|10138.187291249633|10138.187110766768|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb28fcecff69`|svg-path|y|10138.187291249633|10138.187110766768|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab041c2c6bf`|description-wrap|y|10141.009765625|10141.010000824928|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab041c9b477`|description|y|10141.009765625|10141.010000824928|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab04d2b4fc1`|Button / Variant=Ghost, Size=Md, State=Default|x|12208.99988746643|12208.999999523163|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab04d2b4fc2`|label|x|12223.00051856041|12222.99999833107|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab04d2eb3ae`|Button / Variant=Primary, Size=Md, State=Default|x|12298.999061346054|12298.999999284744|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab04d2eb3af`|label|x|12312.999431610107|12313.000000596046|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eaad7f60fabd`|SDK / ReferenceChip / Appearance=Skill, Mode=Display|width|85|84|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eaad7f68c241`|label|width|85|84|approved-intrinsic-width22-data-compatible|True|
|`e24280e9-9035-8039-8008-eaadd874a514`|SDK / ReferenceChip / Appearance=Command, Mode=Display|width|43|42|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eaadd879ce40`|label|width|43|42|approved-intrinsic-width22-data-compatible|True|
|`e24280e9-9035-8039-8008-eaadf8ce170d`|SDK / ReferenceChip / Appearance=Folder, Mode=Display|width|143.00000500679016|141.9999942779541|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eaadf95d342c`|label|width|124.99999904632568|124|approved-intrinsic-width22-data-compatible|True|
|`e24280e9-9035-8039-8008-eaae157ec612`|SDK / ReferenceChip / Appearance=Session, Mode=Display|width|152.99999618530273|152.00009107589722|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eaae16399665`|label|width|134.99994325637817|134|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab09723247f`|SDK / ReferenceChip / Appearance=File, Mode=Display|width|90.99999731779099|89.99999940395355|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`e24280e9-9035-8039-8008-eab097232480`|label|width|72.99999850988388|72|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1562b74f36`|label|width|80.00000029802322|79|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb15697ada1b`|label|width|80.00000029802322|79|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb156a4050ce`|label|width|80.00000083446503|79|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb156b3cfa4f`|label|width|35.99999922513962|34|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb1570b23988`|label|width|35.99999922513962|34|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb15713a0ef0`|label|width|36.00000202655792|34|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb1589503244`|Activation specimen / Default / display-instance approximation|width|143.00000500679016|142.00002336502098|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1589503245`|label|width|124.99999904632568|124.00000000000011|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb158cce508e`|Activation specimen / HoverFocus / display-instance approximation|width|143.00000500679016|142.00002336502098|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb158cce508f`|label|width|124.99999904632568|124.00000000000011|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb159441b984`|label|width|124.99999904632568|124.00000000000011|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb1597a4b0d6`|Activation specimen / Default / display-instance approximation|width|152.99999618530273|152.00001525878906|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1597a4b0d7`|label|width|135.00007104873657|134|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb159ce36487`|Activation specimen / HoverFocus / display-instance approximation|width|152.99999618530273|152.00001525878906|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb159ce36488`|label|width|135.00007104873657|134|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb15a0d49ada`|label|width|135.00007104873657|134|approved-intrinsic-width22-data-compatible|True|
|`e24280e9-9035-8039-8008-eaaee4f45e45`|Button / Variant=Primary, Size=Md, State=Default|x|8579.999842643738|8580|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb2a201f920d`|value|x|8588.000121295452|8588|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb290aceaf6e`|label|x|8044.000172615051|8044|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb297a75466e`|SDK / Tag / Tone=quiet|width|70.99999785423279|70|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb297a75466e`|SDK / Tag / Tone=quiet|x|8119.999751091003|8120.000000000001|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb297a8d594b`|label|width|55.00000262260437|54|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb297a8d594b`|label|x|8128.000389099121|8128|declared-flex-flow7-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dadd3fac5`|SDK / Tag / Tone=outline|width|52.99999761581421|52|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dadd3fac5`|SDK / Tag / Tone=outline|x|8039.9997816085815|8040|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dadfd06fc`|tag-label|width|36.00000202655792|35|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dadfd06fc`|tag-label|x|8048.500470817089|8048.5|declared-flex-flow7-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3db0207ecb`|SDK / Tag / Tone=solid|width|52.00000298023224|51|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3db05af077`|tag-label|width|36.00000202655792|35|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3db05af077`|tag-label|x|8314.00047659874|8313.999949216843|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dba3eca5b`|SDK / Tag / Tone=neutral|width|52.00000298023224|51|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dba3eca5b`|SDK / Tag / Tone=neutral|x|8571.999830722809|8572|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dba75e496`|tag-label|width|36.00000202655792|35|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dba75e496`|tag-label|x|8580.000501155853|8580|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dbc2c1119`|SDK / Tag / Tone=quiet|width|70.99999785423279|70|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dbc2c111a`|label|width|55.00000262260437|54|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dbc2c111a`|label|x|8846.000425100327|8846.000036001205|declared-flex-flow7-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dc54497a0`|SDK / Tag / Tone=success|width|52.00000298023224|51|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dc560ea94`|tag-label|width|36.00000202655792|35|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dc560ea94`|tag-label|x|8048.000467300415|8048.0000677108765|declared-flex-flow7-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dc748b3bb`|SDK / Tag / Tone=info|width|52.00000298023224|51|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dc7845690`|tag-label|width|36.00000202655792|35|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dc7845690`|tag-label|x|8314.00047659874|8313.999949216843|declared-flex-flow7-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dd17349ae`|SDK / Tag / Tone=warning|width|52.00000298023224|51|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dd17349ae`|SDK / Tag / Tone=warning|x|8571.999830722809|8572|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dd1bb3e70`|tag-label|width|36.00000202655792|35|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dd1bb3e70`|tag-label|x|8580.000501155853|8580|declared-flex-flow7-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dd3841d94`|SDK / Tag / Tone=danger|width|52.00000298023224|51|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dd3841d94`|SDK / Tag / Tone=danger|x|8837.999712228775|8838|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb3dd3a76847`|tag-label|width|36.00000202655792|35|approved-intrinsic-width22-data-compatible|True|
|`644554f3-9c28-803f-8008-eb3dd3a76847`|tag-label|x|8846.000510454178|8846|declared-flex-flow7-data-compatible|True|
|`644554f3-9c28-803f-8008-eb446227289d`|label|x|8048.000514984131|8048|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb44637aeb4b`|SDK / Pill / Active=True,State=Default|x|8405.99988603592|8406|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb4463b02f17`|pill-label|x|8414.000380516052|8414|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb446d98f71c`|label|x|8780.000124931335|8780|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb446f600eb7`|SDK / Pill / Active=False,State=Hover|x|8039.999872207642|8040|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb446fba036f`|pill-label|x|8047.999828338623|8048|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb44786afbdb`|SDK / Pill / Active=True,State=Hover|x|8405.99988603592|8406|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb447901a318`|pill-label|x|8414.000380516052|8414|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb4678ffceac`|SDK / Pill / Active=True,State=Default|x|8771.999545097351|8772|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb4678ffcead`|pill-label|x|8780.000402450562|8780|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|
|`644554f3-9c28-803f-8008-eb1035812899`|gallery-title|width|189.99999618530273|189|NOT-covered-by-declared22/7;derived-or-other-cause-unproved|False|

## Все79 richtext/paragraph/range checks

Before=afterexact. Paragraph/growType такжесвереныс2066,62actualextras2084. Все79rangeFills=afterfill,одинopaque. Line-numbers actualText.align=right,TextRange.align=left; обаunchangedпротивсобственныхbaseline. RangealignнесравнивалсясText.align.

|ID|Paragraph align|Range align|GrowType|Status|
|---|---|---|---|---|
|`644554f3-9c28-803f-8008-eb104617a043`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb10cb08790d`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb10cb9e53f9`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb10cc6e8b7d`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb1122e9263e`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb112487f3d1`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb113420a0d9`|left|left|auto-height|PASS|
|`644554f3-9c28-803f-8008-eb11504578f7`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1151f9e7b1`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb14ccf666c6`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb1562b74f36`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb15697ada1b`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb156a4050ce`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb156b3cfa4f`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1570b23988`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb15713a0ef0`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb157595dd57`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb157e402da8`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1581a7eaa2`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1589503245`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb158cce508f`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb159441b984`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1597a4b0d7`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb159ce36488`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb15a0d49ada`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb191bb8f1dd`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb1933ad15b0`|left|left|auto-height|PASS|
|`644554f3-9c28-803f-8008-eb1979d2835e`|left|left|auto-height|PASS|
|`644554f3-9c28-803f-8008-eb1ddd7721f2`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1de37ea7cb`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb1de4bcf383`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1df2af40e0`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1df32b1e12`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb1e98c47340`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb1e98e397f1`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb1e9900544b`|left|left|auto-height|PASS|
|`644554f3-9c28-803f-8008-eb1ebf5a2a5b`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1f4263a115`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb1f5746f80f`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb221519860e`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb22bc4d1552`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb297a8d594b`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb2b4a5d3de0`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb2bd22e26c8`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb2bd2ac0070`|left|left|fixed|PASS|
|`644554f3-9c28-803f-8008-eb3dadfd06fc`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb3dbc2c111a`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb3dc560ea94`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb3dc7845690`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb3dd1bb3e70`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb3dd3a76847`|left|left|auto-width|PASS|
|`644554f3-9c28-803f-8008-eb52ad84bb11`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-ea915b00c348`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-ea92fccc5339`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eaad7f68c241`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eaad84d4c491`|left|left|auto-height|PASS|
|`e24280e9-9035-8039-8008-eaad85259579`|left|left|auto-height|PASS|
|`e24280e9-9035-8039-8008-eaad85795381`|left|left|fixed|PASS|
|`e24280e9-9035-8039-8008-eaada5b1b3b8`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eaadb70c33d4`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eaadd879ce40`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eaade83b48f0`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eaadf95d342c`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eaae02f667a6`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eaae9e7f2cec`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eab0112c75f7`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eab028db42c4`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eab05848bdaf`|right|left|fixed|PASS|
|`e24280e9-9035-8039-8008-eab095d3a738`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eab0a7a47f95`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eab0b939a692`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eab0c25b1c9f`|left|left|fixed|PASS|
|`e24280e9-9035-8039-8008-eab0c2e3ef12`|left|left|fixed|PASS|
|`e24280e9-9035-8039-8008-eab1282d210c`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eab14aa71673`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eab14c362e24`|left|left|fixed|PASS|
|`e24280e9-9035-8039-8008-eab16e6d6b57`|left|left|auto-width|PASS|
|`e24280e9-9035-8039-8008-eab20d445b5a`|left|left|fixed|PASS|
|`e24280e9-9035-8039-8008-eab33f3de14f`|left|left|auto-width|PASS|

## Операционные failures не исчезли

-17arraytokenvalues первоначальноложносравнилипоobjectidentity. Comparatorисправленcanonicalexact/noδ; independent17arraysunchanged.
-Stroke setter очищал5widthbindingsна10underlineRect,восстановленыотдельнымиcalls;frozenjournalдокументируетпервые2. Current10×5exact.
-Ровно8уникальныхtextbindingrequests первоначальнонеpersisted,missingповторены. Текущие113gettersPASS. ВJSONсохранены8IDsи7batchfailureentriesverbаtim.
-StrictOriginalBBoxFAIL retained;intrinsicapprovalнеотменяетfixedgeometrystrictness.
-Ранние2combinedprotectedprobes `in undefined` упали;guardedpagewisecaptureпрошёл. Mutationexperimentнет.
-Первыйdraftэтогоoffline reviewостановилсянаassertionтипshape`rect`вместоexposed`rectangle`;исправлентолькотипassertion. Reportsещёнебылисозданы;rerunпрошёл.

[run.md](<run.md>) историческиостаётсяpartial2100, неактуальнымfinalreceipt; оннепереписан. Current2120источникопределяетreview.

## Источники и SHA-256

- [contrast-after-paints.json](<contrast-after-paints.json>): `c2518090b2ac10e1e93999dadfbfdb4ffda10b47a1932ee903c859ba3e3e5f62` (8807689bytes).
- [proposed-contrast-plan.json](<proposed-contrast-plan.json>): `0c747501038fe2ed8547eb0592a031cc837d7128aae71cbd23054313f7f5d126` (82165bytes).
- [contrast-approval.json](<contrast-approval.json>): `04fa98260a6daddb71c40d2d32d2237be18d318819af51932a1253747ed2529f` (593bytes).
- [intrinsic-sizing-approval.json](<intrinsic-sizing-approval.json>): `b94e09a7af7178e54d42d286d1cd30b1b222ac38938af47da9e3cc5e51b11770` (629bytes).
- [library-live-2084.json](<library-live-2084.json>): `2c1db968f5f09deb9452e1e04cb9bc17c8ed3cbf91bfe6198faa679f350f9e7c` (2552381bytes).
- [governance-live-2084.json](<governance-live-2084.json>): `97683a5936014d304baf6af6a85a72c7557acef65a96cf502aae5562c9d5a738` (7794672bytes).
- [contrast-after-definitions.json](<contrast-after-definitions.json>): `385e026e14c5e0c78ec8aeafeff8b910727c5932083fcef15b3b93195aabf05f` (2332421bytes).
- [library-contrast-analysis.json](<library-contrast-analysis.json>): `9d177c6a45603ee2ee525403d7034129aa0073b1adcb74e0bac1999f0789a49f` (1541351bytes).
- [proposed-role-impact.json](<proposed-role-impact.json>): `c1e6f4cb9e6df0923f062b1150180e6316f22311b73e6c6776ebf0bae148c2f3` (23456bytes).
- [run.md](<run.md>): `d56fb2817cae9e51b9885b78fa78f3a2b80169a726dff678f4badacd93cf5644` (10032bytes).
- [accessibility-audit-2066.json](<../design-preparation-2026-11-17/accessibility-audit-2066.json>): `5791789267ec717bb66fe75e2ccb7149624958a15f2c2d9e91737ab6a9f36e2a` (1199806bytes).
- [page-585ce1b5-f426-8075-8008-ea64d1615f4a-chunk-000.json](<../design-preparation-2026-11-17/page-585ce1b5-f426-8075-8008-ea64d1615f4a-chunk-000.json>): `773e4471a7a0df5b115a80b834fc0b5e8d3565c5018f1d3f406b129c9b65416a` (1669429bytes).
- [page-585ce1b5-f426-8075-8008-ea64d1615f4a-chunk-010.json](<../design-preparation-2026-11-17/page-585ce1b5-f426-8075-8008-ea64d1615f4a-chunk-010.json>): `a4720b53ddb83182cbddb1183914929a45208c4a56102abfcdb2669c9e761461` (1517761bytes).
- [page-925637fb-a6f8-8043-8008-ecb971ce1422-chunk-000.json](<../design-preparation-2026-11-17/page-925637fb-a6f8-8043-8008-ecb971ce1422-chunk-000.json>): `732d1eb47e223eab3d11577496d6f2e29e0ed77442978f526dfee21c11fb4f1a` (10936589bytes).
- [page-e24280e9-9035-8039-8008-eaaae532427e-chunk-000.json](<../design-preparation-2026-11-17/page-e24280e9-9035-8039-8008-eaaae532427e-chunk-000.json>): `9503e05c1514423ce7a0673e5786c35f01bfaec04a56c92e53ea08261ad7183c` (476343bytes).

## Handoff

Владелец — **lead**: зафиксировать113direct+2inherited=115actualpaintIDs; разобрать109непокрытыхgeometryfields иотдельныйlocal/globalcase, получитьнедостающие20rich/paragraphдоказательствоиPNG. ДоэтогонельзяобъявитьfullscopePASS/fullAA. Reviewerничегонеприменял.

## Точные trace двух inherited copies (последующее уточнение)

Эти значения сверены независимо по alreadycaptured2120 rows/catalog; source113 IDs, child path иcurrentrole/paint совпали. По leadreadback обеcopy находятся внутри другогоmain; публичныйcomponentRefShape длянихnull. Null не трактовалсякак отсутствие inheritance.

|Copy text|Copy head|Component|Catalog main|Child path|Approved source text|
|---|---|---|---|---|---|
|`e24280e9-9035-8039-8008-eab097232480`|`e24280e9-9035-8039-8008-eab09723247f`|`e24280e9-9035-8039-8008-eaadb890011d`|`e24280e9-9035-8039-8008-eaada4c22266`|[1]|`e24280e9-9035-8039-8008-eaada5b1b3b8`|
|`644554f3-9c28-803f-8008-eb34f3b17a3f`|`644554f3-9c28-803f-8008-eb34f3b17a3e`|`644554f3-9c28-803f-8008-eb18d385c2d6`|`644554f3-9c28-803f-8008-eb14ccd4464e`|[1]|`644554f3-9c28-803f-8008-eb14ccf666c6`|

Итого:115actual paint/binding shapeIDs =113approveddirect +2tracedinherited. СтрогийglobalBBoxFAIL и109unprovengeometryfields сохраняются; visualacceptancePENDING. Никакие старые plan/analysis artifacts не изменены.

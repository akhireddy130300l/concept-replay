# Bucks implementation handoff v1

Private virtual portfolios only. Preserve the pasted isolation and validation plan. Implement now. No brokerage integration, real orders, production promotion, paid infrastructure or public publishing. Keep the existing app independent. No historical predictions may count as forward observations.

## Proposed frozen research policy v1

Seed once on first validated session close with 1.718558 virtual ARM shares, zero cash, historical cost context 437.32 per share. Use fresh market mark. No live holdings sync. Show a glossy animated mobile gauge for primary cash plus current holdings once, including ARM. Track declines. First verified close at or above 1000 permanently unlocks 2500 and a dated contribution report. No bonus points. Separate legacy ARM changes and conversion costs from net contribution by model including realized and unrealized gains, fees, actions, rounding. Reconcile to change in primary equity. Show missing valuations without unlocking.

One primary ledger with 11 equal fractional allocations, one per strategy, tracked separately with exact residual accounting. Also independent comparison accounts each seeded identically, excluded from the gauge. For each allocation after first complete valid batch, precommit sale of its seeded ARM at next regular open. Assume proceeds available next session, never spend ahead of observed sale. Use fresh after-close forecasts for next open when funded. Every cycle take top 3 within each model equally, descending output then ticker ascending. No overlapping cycles in an allocation. Buy from cash including costs, sell at tenth held session close. Block same-symbol opposite trades across the primary on same date, prioritize scheduled exits, skip conflicting entries and report idle cash. No same-day round trips, borrowing, deposits or shorts. Use 0.00075 per side as provisional combined friction, raw cash fills and explicit corporate actions. No invented fills. Reserve funds before execution. Missing signals block new decisions, never erase scheduled exits. Grade daily independently. Compare holding ARM, converted SPY and 20-session momentum. Report cost sensitivity. Goals cannot modify allocation or risk.

## External runner

Implement private scheduled Python 3.12 workflow plus manual dry run, setup checklist, scoped authenticated API and retry-safe worker. Show missing configuration until end-to-end verified. No executable uploads to app. Fetch trusted original SwingResults.zip privately in runner. Verify pinned SHA256 before opening, then member hashes before joblib loading. Never execute archive scripts. Original archive includes offline data not needed by the app. Supply a secure private storage setup path. No chat credentials.

Archive SHA256 9ddf94ba39e0d75704b7e93a7eca414ddf695a0615af60e015bc8169995f8c19

Training manifest (sha256 here refers to training data)
```json
{
  "dataset": "Swing_2026-12-25_full.zip",
  "sha256": "ec6a1721e89ce556cb3d5e99473f968b134b1cd1d6008219d4d3abbd25f17640",
  "target": "next_open_to_held_session_10_close_v1",
  "feature_version": "price_regime_18_v1",
  "experiment": "all_models_v1",
  "policy": "research_only_v1",
  "cost_fraction": 0.0015,
  "seed": 42,
  "return_unit": "fraction",
  "python": "3.12.16 (main, Dec  8 2026, 22:30:23) [Clang 23.1.3 ]",
  "verified_universe": false,
  "promotion": false,
  "ensemble": [
    "Logistic",
    "ExtraTrees",
    "HistGB",
    "NeuralNet",
    "LightGBM",
    "XGBoost"
  ]
}
```
Member SHA256
```
adcdb4ec6da6732bb3b50dcc600955abcf527905e9316f442094cc2aa2bcb63b  CatBoost.joblib
3fa75e5a8512cc35d3182307e82ba4070330e0d8e412894fb1f6ce6d3690b756  ElasticNet.joblib
86fa01bf7ca2fbcefc44804c25a21864c610b0b5f2737b4ff8b7a1d1b8059b00  HistGB.joblib
1c0138d466a3489a7430a49ef1c3603d13ae2f32c33cfd2b6e661d21a17e2de3  scaler.joblib
0a04458130df1023b828b36f3735559808bc2f1c293c379908c6cdc49abd63cb  requirements.txt
c4269b4f0ebac8405be0d29277c7faa880b6112b82710908e0c67f42e1748085  features.json
7e3ace47d9c46194e71a5a395e535d1d275ca4a159053616ea4fba913629a050  Logistic.joblib
4dd819527f5d936dfb0d07004a9beef7ecbdb2c2e655b694fa80719af2e4f8c9  BalancedRF.joblib
f79c7abd10b529d5cf3b898c85ab0d5e47dab2f446f4699fdaed0098014276db  XGBoost.joblib
b81f2d302a30d51796bc177892c5ef60c0b64fe2c8fb249054ae909828ed0ae9  calibration.json
084669a327ff01e638a586d6b2c07d90e6660620c28d96ad50dadc8be2f42335  manifest.json
5b450a5012b9c50bf4af08be2efc7df704c02814cad8e1b0558b1a706ede07e6  Ridge.joblib
eda0f70f3e18ce95500230be79f15107e5c716acf9f7f1053fbfef8b510ef767  NeuralNet.joblib
39ef77b5dea010c4cb57ff96cb7d38d016b8264c23e0cdce757116dbaac79194  LightGBM.joblib
48c60aeee83b801d6645490fd197bf9d0894c72e8433b2692c30b9b23dd696f9  ExtraTrees.joblib
```
Runner dependencies
```
numpy==2.3.5
pandas==2.2.3
scipy==1.17.0
scikit-learn==1.8.0
imbalanced-learn==0.14.1
sklearn-compat==0.1.7
xgboost-cpu==3.1.3
lightgbm==4.6.0
catboost==1.2.10
joblib==1.5.3
pyarrow==25.0.1

```
Feature order
["r1", "r5", "r10", "r20", "r60", "vol5", "vol20", "range", "intraday", "volume_ratio", "drawdown", "trend", "relative", "spy5", "spy20", "spyvol", "vix", "vix5"]

For each completed US session use Alpaca SIP raw OHLCV and all-adjusted close, adjusted SPY and Cboe VIX on SPY sessions. After-close availability required. Prior month end top 500 based on median positive raw close times volume over 63 sessions (minimum 40), raw close >=5, month-end evidence. Reconcile candidate filter and tie rules with collection code or version prospective differences explicitly. Exclude DWT FNGU FXE GLD GLDM PHYS PSLV QQQ UWT after selection without replacement. Require 61 uninterrupted positive-volume sessions, no future fills. Preserve limitations on identities, survivorship, historical rankings and terminal payouts.

rN adjusted close fractional change, volN sample standard deviation of daily returns, range (high-low)/close, intraday close/open-1, volume_ratio natural log(raw dollar volume / trailing 20 median), drawdown and trend adjusted close divided by trailing 61 max and mean respectively minus 1. relative r20 minus spy20. spy5 and spy20 adjusted SPY returns, spyvol trailing 20 sample std daily returns, vix level and vix5 fractional change. Clip ordered float64 features to [-10,100] then apply scaler.joblib transform.

Ridge predicts net fraction. Other estimators output predict_proba column 1. Ensemble averages manifest ensemble members before calibration. Each classifier including Ensemble applies sigmoid(w * raw + b) using these [w,b] pairs. Model IDs are exact keys plus Ridge. Probability target is gross adjusted ten-session return minus 0.0015 strictly above zero. Never average calibrated scores with Ridge. Preserve negative slopes and disclose them.
{"BalancedRF": [11.11016485443372, -5.318483036231622], "ExtraTrees": [0.05343981579957056, 0.10006625444771206], "NeuralNet": [0.19681167071909117, 0.025742742453101645], "ElasticNet": [5.665067311631758, -2.8065605794193766], "LightGBM": [-0.700353733477594, 0.4976587992725112], "XGBoost": [1.955498997822843, -0.9004313258323321], "CatBoost": [-2.1605865067625283, 1.266640582653638], "HistGB": [2.6415845565983824, -1.2666082858776473], "Logistic": [5.680995799508341, -2.814854743555051], "Ensemble": [2.3167089385637496, -1.087327337441769]}

Receipt v1 must bind authenticated owner server-side. Require experiment and model versions, batch ID, signal session, availability cutoff UTC, feature and universe digests, expected count, rows with ticker, security identity where available, output type (probability_net_positive or expected_net_fraction), finite value or explicit failure. Use a server deadline 15 minutes before next open. Return receipt ID, timestamp, acceptance status and counts. Provide exact endpoint and example contract. Validate full workflow including failed/delayed runs, zero cash and preservation of original models. Report test evidence and any remaining manual steps.

## Historical reference only
Final fit cutoff and walk-forward counts
```csv
start_year,train_rows,latest_train_exit,first_out_of_train_signal,calibration_rows,scored_including_unknown
2024,835819,2023-12-28,2024-01-02,119486,246472
2021,462508,2020-12-30,2021-01-04,0,119524
2022,587334,2021-12-30,2022-01-03,0,119134
2023,711796,2022-12-29,2023-01-03,0,118605

```
2024 calibration, 2025–26 test. No readiness certification. Classifier AUC gate 0.55 remains unmet. Ridge and momentum AUC are rank diagnostics only. Top-three means use overlapping dates.
```csv
rows,positive_share,auc,average_precision,brier,ece,window,method,selected,unknown,net_top3,win_share,net_at_30bp,net_at_50bp,worst_case_missing_loss,mae,mean_minus_momentum,lower,upper,min_offset,max_offset,development_auc
241502,0.5104636814601949,0.5205689366398885,0.5421229506466333,0.2523547707800711,0.0326533309384045,test,BalancedRF,1461,0,0.0072846788860643835,0.5653661875427789,0.005784678886064383,0.0037846788860643834,0.0072846788860643835,,-0.010158846193309876,-0.03804926524511043,0.017843386691976784,0.000949814813452751,0.013926422297937429,0.5121865843135031
241502,0.5104636814601949,0.5326466419530518,0.5595146276464937,0.2503503134853104,0.02157140324896001,test,ExtraTrees,1461,0,0.013349572338283088,0.5530458590006845,0.011849572338283088,0.009849572338283088,0.013349572338283088,,-0.004093952741091173,-0.033616883420406224,0.0251004627239079,0.0051688199768803456,0.02667076230513571,0.5150880150445895
241502,0.5104636814601949,0.5193185318786218,0.5382398948939592,0.2501430104603297,0.0206821355839093,test,NeuralNet,1461,0,0.0038309636761760598,0.5085557837097878,0.0023309636761760597,0.0003309636761760597,0.0038309636761760598,,-0.013612561403198204,-0.037703333037982706,0.010201982177638829,-0.014838422818714819,0.016450114133574015,0.4896594891597894
241502,0.5104636814601949,0.529160835586591,0.5463825572097373,0.2504431979597233,0.03699695622334933,test,ElasticNet,1461,0,0.0031793975904381043,0.5167693360711841,0.0016793975904381042,-0.0003206024095618958,0.0031793975904381043,,-0.014264127488936159,-0.03785217876762868,0.00879486200203252,-0.00252757002406613,0.013102545107626474,0.5289909154083112
241502,0.5104636814601949,0.4918018032507308,0.5210202579581354,0.25042331600539147,0.023103979529617735,test,LightGBM,1461,0,0.01623920364448477,0.5154004106776181,0.014739203644484769,0.012739203644484769,0.01623920364448477,,-0.0012043214348894935,-0.019409960402182864,0.018097263910148677,-0.011953287487560551,0.04040340363702026,0.4995445289125346
241502,0.5104636814601949,0.5092272305137806,0.5332805668217782,0.2504050068395672,0.031674853637097544,test,XGBoost,1461,0,0.003973643649714866,0.5256673511293635,0.002473643649714866,0.00047364364971486583,0.003973643649714866,,-0.013469881429659398,-0.039977033834491756,0.013258859521923858,-0.001978487761592385,0.010255258577079577,0.5010382981047986
241502,0.5104636814601949,0.4939460145953467,0.5256662802161962,0.25085162595225713,0.04174588590345268,test,CatBoost,1461,0,0.013795107194134333,0.4996577686516085,0.012295107194134333,0.010295107194134333,0.013795107194134333,,-0.0036484178852399267,-0.021250082599274994,0.015985531361225436,0.00855639836992413,0.02397692805797414,0.49494471959535585
241502,0.5104636814601949,0.5044302507513488,0.5284568952944506,0.25074098761021046,0.032940527430935555,test,HistGB,1461,0,0.0031034481647639937,0.5236139630390144,0.0016034481647639936,-0.0003965518352360064,0.0031034481647639937,,-0.01434007691461027,-0.041570652019733825,0.012655306593533514,-0.0027696869078767455,0.011409057702839636,0.5051796454010464
241502,0.5104636814601949,0.5291699892280957,0.546338174259207,0.2504565508986933,0.03700959652211744,test,Logistic,1461,0,0.0035591958551309073,0.5167693360711841,0.0020591958551309073,5.9195855130907225e-05,0.0035591958551309073,,-0.013884329224243357,-0.03733498233277343,0.009117732198694222,-0.004195420378109562,0.01344770837085231,0.528994814480513
241502,0.5104636814601949,0.4986897407743068,0.5223090168394546,,,test,Ridge,1461,0,-0.0005286228940240837,0.45722108145106094,-0.002028622894024084,-0.004028622894024084,-0.0005286228940240837,0.06318888206239355,-0.017972147973398345,-0.039986326272793915,0.004676884802834488,-0.013026293382214399,0.022947969248827263,0.519336235245066
241502,0.5104636814601949,0.5207607314647542,0.5349633926383562,0.24996434046108265,0.023103554988114124,test,Ensemble,1461,0,0.005622644542050972,0.5222450376454483,0.004122644542050972,0.002122644542050972,0.005622644542050972,,-0.011820880537323287,-0.03752974283099076,0.013546482841857678,-0.0008690598619151719,0.018089406805965276,0.5002979743849222
241502,0.5104636814601949,0.48705046767715,0.5024280221755014,,,test,Momentum,1461,0,0.017443525079374262,0.48802190280629704,0.01594352507937426,0.013943525079374262,0.017443525079374262,,0.0,0.0,0.0,0.0026068222518860562,0.03788310099107278,0.49521866579234003

```

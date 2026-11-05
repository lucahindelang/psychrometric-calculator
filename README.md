# h,x-Rechner Web-App

Statische Web-App zur Berechnung von Zuständen und Zustandsänderungen feuchter Luft mit h,x-Diagramm nach Mollier.

## Funktionen

- Frei wählbarer Referenzdruck in hPa, Pa, kPa, bar oder über die Meereshöhe (Normatmosphäre)
- Vorgabe von **zwei beliebigen Größen**: t, φ, x, h, t_f, τ, p_D, p_s, x_s, Dichte ρ oder spezifisches Volumen v – alle übrigen werden berechnet
- h,x-Diagramm mit Isothermen, Isenthalpen, Linien konstanter relativer Feuchte, Nebelgebiet sowie Taupunkt- und Feuchtkugel-Konstruktion
- Klick ins Diagramm übernimmt den Punkt (t, x) als Eingabe, beim Überfahren werden t, x, φ und h angezeigt
- Zustände speichern und **Prozesse** anwenden (Pfeile im Diagramm, Prozessübersicht mit Kennwerten):
  - Erwärmen (Erhitzer) – x = konst.
  - Trockene Kühlung – x = konst., Prüfung auf Taupunktunterschreitung
  - Kühlung mit Entfeuchtung – Gerade zum Sättigungspunkt bei t₀,eff, Entfeuchtungsgrad η_K
  - Befeuchtung mit Wasser – dh/dx = c_W · t_W, Befeuchtungsgrad η_B
  - Dampfbefeuchtung – dh/dx = h_D = 1,86 · t_D + 2501
  - Mischung zweier Luftströme – Massen- und Energiebilanz
  - Wärmerückgewinnung – Temperaturänderungsgrad Φ_t
- Leistung Q̇ = ṁ_L · Δh und Wasser-/Kondensatmenge ṁ_W = ṁ_L · Δx aus dem Volumenstrom
- Textausgabe mit Rechenweg zum Kopieren
- Speicherung der Eingaben und Zustände im Browser (localStorage)

## Hinweise

Der Sättigungsdampfdruck wird nach Sonntag (1990) berechnet, unter 0 °C über Eis. Die Enthalpie folgt `h = 1.006 * t + x * (2501 + 1.86 * t)`.
Nicht kombinierbar sind Größen mit derselben Information: x, p_D und τ untereinander, t, p_s und x_s untereinander sowie h mit t_f (Linien nahezu parallel). Zustände im Nebelgebiet (φ > 100 %) werden nicht berechnet.

## Quellen

- B. Wollscheid, C. Kaup: *Raumlufttechnik h,x-Diagramm – Wärmerückgewinnung und energieeffiziente Raumlufttechnik*, Umwelt-Campus Birkenfeld, Hochschule Trier ([PDF](https://www.umwelt-campus.de/fileadmin/Umwelt-Campus/User/CKaup/RLT_hx_Diagramm_BW_2023.pdf))
- Recknagel, Sprenger, Albers: *Taschenbuch für Heizung + Klimatechnik*, Deutscher Industrieverlag
- [h,x-Diagramm – chemie.de Lexikon](https://www.chemie.de/lexikon/H-x-Diagramm.html)

## GitHub Pages

Die App benötigt keinen Build-Schritt. `index.html`, `style.css` und `app.js` können direkt als statische Seite gehostet werden.

# Distancia y zona de proximidad

`src/app/location/geofence.ts` convierte grados a radianes con π/180. Con latitud φ y longitud λ, aplica `a = sin²(Δφ/2) + cos(φ₁)cos(φ₂)sin²(Δλ/2)`. Después calcula `d = 2R·asin(√a)` con R = 6.371.000 m. Acota `a` al intervalo [0, 1] para evitar resultados inválidos por redondeo.

La zona acepta radios entre 1 y 100.000 m. Se considera dentro cuando d ≤ radio. El estado muestra una advertencia si la precisión informada solapa el límite. Una muestra ambigua no confirma una entrada o salida. El centro se puede tomar de una lectura actual o tocarse en el mapa. El seguimiento de las transiciones funciona mientras el módulo está visible. Se trata de una evaluación geométrica en primer plano.

Ejemplo de ensayo con el centro de la ruta virtual en 18.473760°, −69.883150°. La muestra en 18.475640°, −69.883150°, queda a unos 209 m del centro, fuera del radio de 150 m. Este cálculo utiliza puntos públicos de demostración. `tests/location.unit.test.ts` cubre igualdades, distancias, puntos dentro y fuera, coordenadas negativas, antimeridiano, antípodas y entradas inválidas.

#!/bin/bash
# El SPW (geoservices.wallonie.be) renovo su certificado el 2026-12-28 y el servidor solo envia el certificado final, sin el
# intermedio "GlobalSign GCC R46 OV TLS CA 2025": Python falla con "unable to get local issuer certificate". Se anade ese
# intermedio publico (descargado de secure.globalsign.com y firmado por GlobalSign Root R46, que ya esta en el almacen de Ubuntu).
# La verificacion TLS sigue activa. Autorizado por Mario el 2027-01-02. El intermedio caduca el 2029-06-23;
# retirar este paso cuando el SPW envie la cadena completa.
set -e
D="$(cd "$(dirname "$0")" && pwd)"
openssl verify -CAfile /etc/ssl/certs/ca-certificates.crt "$D/certs/globalsign-gcc-r46-ov-tls-ca-2025.pem"
sudo cp "$D/certs/globalsign-gcc-r46-ov-tls-ca-2025.pem" /usr/local/share/ca-certificates/globalsign-gcc-r46-ov-tls-ca-2025.crt
sudo update-ca-certificates >/dev/null
echo "GlobalSign GCC R46 OV TLS CA 2025 anadido al almacen de confianza"

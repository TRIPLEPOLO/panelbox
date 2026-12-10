# Panel Box

Panel Box es mi panel para la tablet: seguimiento de proyectos, aplicaciones, notificaciones, rendimiento del PC y
controles del PC desde una pantalla táctil.

Este repositorio es un fork de [PhoneBox](https://github.com/ersinkoc/phonebox), de Ersin KOÇ, publicado bajo la
[licencia MIT](LICENSE). La licencia y el aviso de copyright originales se mantienen tal cual. La documentación
completa del proyecto original en español está en [docs/README.es.md](docs/README.es.md).

## Cómo funciona

Tiene dos partes:

- **Agente de escritorio** (.NET 10, en `agent/`): corre en el PC (Windows, Linux o macOS), lee CPU, GPU, RAM,
  discos, red, procesos, sesiones de IA, GitHub, etc., y sirve la página de ajustes y el editor de paneles en
  <http://127.0.0.1:8765>.
- **App Android** (en `android/`): muestra el panel a pantalla completa en horizontal. Funciona en tablets Android
  5.0 o superior. Para iPad solo existe una app experimental en `ios/` que se compila con Xcode y no tiene todas las
  funciones.

La tablet se conecta al PC por USB (con depuración USB) o por Wi‑Fi.

## Puesta en marcha rápida (versión publicada)

Es la forma más sencilla de probarlo, usando las versiones oficiales de PhoneBox.

1. **Instala el agente en el PC.** En Windows, en PowerShell:

   ```powershell
   irm https://raw.githubusercontent.com/ersinkoc/phonebox/main/setup.ps1 | iex
   ```

   En Linux o macOS:

   ```sh
   curl -fsSL https://raw.githubusercontent.com/ersinkoc/phonebox/main/setup.sh | bash
   ```

   Antes de ejecutarlos puedes leer los scripts: [setup.ps1](setup.ps1) y [setup.sh](setup.sh).

2. **Conecta la tablet.**
   - Por USB: activa *Opciones de desarrollador → Depuración USB*, conecta el cable y acepta el aviso. El instalador
     puede instalar la app por ti.
   - Por Wi‑Fi: instala el APK de la [última versión](https://github.com/ersinkoc/phonebox/releases/latest), activa
     *General → Wi‑Fi & Tailscale* en <http://127.0.0.1:8765>, guarda, reinicia el agente y usa *Pair a phone over
     Wi‑Fi* para escanear el código QR.

3. **Diseña el panel.** Abre <http://127.0.0.1:8765>, ve a **Pages**, elige una plantilla, arrastra widgets y pulsa
   **Save**.

## Probar sin instalar nada (vista previa)

Con Python 3, desde la raíz del repositorio:

```sh
python tools/demo-server.py
```

Abre <http://127.0.0.1:8790/panel/> (panel con datos de ejemplo) o <http://127.0.0.1:8790/settings/> (ajustes).

## Compilar desde este repositorio

Necesitas .NET 10 SDK para el agente, y JDK 17 con Android SDK Platform 35 para la app.

```sh
# Agente: ejecutarlo en el PC
dotnet run --project agent/PhoneBox.Agent

# App Android: genera el APK de depuración en android/app/build/outputs/apk/debug/
cd android && ./gradlew assembleDebug
```

En Windows, `.\scripts\build.ps1` genera el APK y los paquetes del agente en `dist/`. Más detalles en
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) y [docs/SETUP.md](docs/SETUP.md).

## Mantenerlo al día con PhoneBox

```sh
git remote add upstream https://github.com/ersinkoc/phonebox.git
git fetch upstream
git merge upstream/main
```

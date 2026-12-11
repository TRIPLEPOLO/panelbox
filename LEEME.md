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

## Seguridad y actualizaciones

En Panel Box **las actualizaciones automáticas vienen desactivadas** y el agente solo busca versiones nuevas en este
repositorio (`TRIPLEPOLO/panelbox`), nunca directamente en el PhoneBox original. Así, nada llega al PC ni a la tablet
sin que antes se haya revisado por seguridad y publicado aquí.

Si ya tenías PhoneBox instalado antes, revisa en <http://127.0.0.1:8765>, en **Updates**, que la casilla de
instalación automática esté desmarcada, porque la configuración guardada se mantiene.

## Instalación desde este repositorio

No uses los instaladores `setup.ps1` / `setup.sh` ni las descargas de PhoneBox: bajan las versiones del autor original,
que no han pasado por la revisión. Usa lo que compila GitHub Actions a partir de este repositorio:

1. En GitHub, abre la pestaña **Actions** de este repositorio y, la primera vez, pulsa el botón verde para activar los
   workflows.
2. Abre la última ejecución correcta de **build** (la de `main`, o la de un pull request ya revisado) y, en **Artifacts**, descarga:
   - `phonebox-agent-win-x64` (o `linux-x64`, `osx-arm64`, según tu PC).
   - `phonebox-apk` (la app para la tablet).
3. **PC:** descomprime el agente en una carpeta tuya (por ejemplo `C:\PanelBox`) y ejecuta `PhoneBoxAgent.exe`.
   Windows SmartScreen avisará porque el programa no está firmado: pulsa *Más información → Ejecutar de todas formas*.
   Se abrirá <http://127.0.0.1:8765>.
4. **Tablet (Samsung Galaxy Tab):** copia `app-debug.apk` a la tablet e instálalo; Android pedirá permitir apps de
   origen desconocido para el gestor de archivos. Si tenías instalada la app oficial de PhoneBox, desinstálala antes,
   porque está firmada con otra clave.
5. **Conexión por USB (recomendada):** en la tablet activa *Ajustes → Información del teléfono → Información de
   software → toca 7 veces "Número de compilación"*, luego *Opciones de desarrollador → Depuración USB*. Conecta el
   cable y acepta el aviso. El agente necesita `adb`: en Windows instálalo con `winget install Google.PlatformTools`.
6. **Diseña el panel:** en <http://127.0.0.1:8765>, ve a **Pages**, elige una plantilla, arrastra widgets y pulsa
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

Traer cambios del original es una decisión manual: primero se revisan por seguridad en un pull request y solo después
se fusionan aquí.

```sh
git remote add upstream https://github.com/ersinkoc/phonebox.git
git fetch upstream
git merge upstream/main
```

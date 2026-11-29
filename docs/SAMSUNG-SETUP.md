# Samsung TV setup notes

## Target

Initial target: Samsung UE50RU7092, 2019 model family, Tizen 5.0. These notes are a setup baseline; always verify the exact installed SDK packages and device behavior.

## Official setup sequence

1. Install Tizen Studio and the Samsung TV Extension using Samsung's official setup instructions.
2. Install the Web CLI package and verify that `sdb` and `tizen` are available.
3. Create a certificate profile in Certificate Manager. Follow Samsung's distributor-certificate requirements for the target retail TV.
4. Enable Developer Mode in the TV Apps settings, enter the PC's LAN IP, confirm and restart the TV.
5. Connect from the PC with SDB and verify the device is listed.
6. Build/sign the TV web app and install its WGT using the CLI.

## Network reminder

- TV's IP address: entered in the local manager.
- Host PC IP: entered into the TV's Developer Mode settings.
- SDB port used by the manager: `26101`.
- PC and TV must be on the same reachable local network.

## Official sources

- [Samsung TV SDK installation](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html)
- [Samsung TV device / Developer Mode](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html)
- [Samsung Tizen command-line interface](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/command-line-interface.html)
- [Samsung application testing FAQ](https://developer.samsung.com/smarttv/develop/faq/application-testing.html?device=htv)

Samsung may update its tools and web documentation. Check the current official instructions before installing or upgrading SDK components.

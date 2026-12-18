# Changelog

All notable changes to this SDK. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [semver](https://semver.org/) (see STABILITY.md).

## [Unreleased]

### Added

- Tools `lookalike_query`, `lookalike_seeds`, `lookalike_backtest`.

## [0.3.0] - 2026-12-18

### Changed

- Version aligned to 0.3.0 with every other Bivrotha SDK.

## [0.2.0] - 2026-12-17

### Added

- `get_preferences` (with `history: true`, who or what set each value) and `set_preferences`.
- Reads the `NET_*` names as fallbacks for the `BIVROTHA_*` variables, like the CLI.
- Tools to look people up, recommend and query analytics (`breakdown` and `query` kinds).

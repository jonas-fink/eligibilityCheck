/**
 * Die Zuordnung Status -> Rolle steht in packages/shared, damit sie auch
 * Tests und spaetere Ausgabewege nutzen koennen (docs/design-system.md 2.4).
 * Hier wird sie nur durchgereicht — nicht neu implementiert.
 */
export { statusRolle, type Rolle } from '@eligibilitycheck/shared';

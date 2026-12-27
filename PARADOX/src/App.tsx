import { useCallback, useEffect, useRef, useState } from 'react';
import { CodexModal } from './components/CodexModal';
import { DialogueBox } from './components/DialogueBox';
import { HUD } from './components/HUD';
import { InventoryModal } from './components/InventoryModal';
import { ChapterMilestoneModal, DefeatModal, PauseModal } from './components/Modals';
import { ShopModal } from './components/ShopModal';
import { Portrait } from './components/Portraits';
import { TitleMenu } from './components/TitleMenu';
import { WorldMapModal } from './components/WorldMapModal';
import { ParadoxEngine } from './game/engine';
import { DialogueChoice, EquipmentSlot, GamePhase, GraphicsQuality, HudSnapshot, PlayableCharacterId } from './game/types';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ParadoxEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ParadoxEngine(canvas, setSnap);
    engineRef.current = engine;
    engine.startLoop();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleBindMinimap = useCallback((el: HTMLCanvasElement | null) => engineRef.current?.setMinimapCanvas(el), []);
  const handleSwitchChar = useCallback((id: PlayableCharacterId) => engineRef.current?.switchCharacter(id), []);
  const handleContextualShift = useCallback(() => engineRef.current?.contextualShift(), []);
  const handleUseAbility = useCallback(() => engineRef.current?.triggerAbilityFromHud(), []);
  const handleUseTonic = useCallback(() => engineRef.current?.useSharedItem('item_tonic'), []);
  const handleInteract = useCallback(() => engineRef.current?.triggerInteract(), []);
  const handleSetPhase = useCallback((p: GamePhase) => engineRef.current?.setPhase(p), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleSetQuality = useCallback((q: GraphicsQuality) => engineRef.current?.setQuality(q), []);
  const handleSetPopulationDensity = useCallback(
    (d: 'low' | 'medium' | 'high') => engineRef.current?.setPopulationDensity(d),
    []
  );
  const handleAdvanceDialogue = useCallback(() => engineRef.current?.advanceDialogue(), []);
  const handleChooseDialogue = useCallback((c: DialogueChoice) => engineRef.current?.chooseDialogue(c), []);
  const handleFastTravel = useCallback((wsId: string) => engineRef.current?.fastTravel(wsId), []);
  const handleEquip = useCallback((c: PlayableCharacterId, itemId: string) => engineRef.current?.equipItem(c, itemId), []);
  const handleUseItem = useCallback((itemId: string) => engineRef.current?.useSharedItem(itemId), []);
  const handlePurchaseUpgrade = useCallback((id: string) => engineRef.current?.purchaseUpgrade(id), []);
  const handleBuyShopOffer = useCallback((index: number) => engineRef.current?.buyShopOffer(index), []);
  const handleUnequip = useCallback((c: PlayableCharacterId, slot: EquipmentSlot) => engineRef.current?.unequipItem(c, slot), []);
  const handleTrackQuest = useCallback((id: string) => engineRef.current?.setTrackedQuest(id), []);
  const handleStartNew = useCallback(() => engineRef.current?.startNewGame(), []);
  const handleContinue = useCallback(() => engineRef.current?.continueGame(), []);
  const handleRecover = useCallback(() => engineRef.current?.recoverAfterDefeat(), []);

  const qualityClass = snap ? `quality-${snap.quality}` : 'quality-medium';

  return (
    <div className={`relative w-screen h-screen overflow-hidden bg-[#101318] ${qualityClass}`}>
      {/* Live 2.5D Stylized Low-Poly Canvas World */}
      <canvas ref={canvasRef} className="pixel-canvas block w-full h-full cursor-crosshair" />

      {/* Cinematic title menu over the live Still Quarter scene */}
      {snap?.phase === 'title' && (
        <TitleMenu
          snap={snap}
          onContinue={handleContinue}
          onNewGame={handleStartNew}
          onSetQuality={handleSetQuality}
          onSetPopulationDensity={handleSetPopulationDensity}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Short Character Introduction Title Card (Jon, Vivian, Yu, Karim) */}
      {snap?.introCard && (snap.phase === 'dialogue' || snap.phase === 'playing') && (
        <div
          key={snap.introCard.id}
          className="fixed top-16 left-1/2 -translate-x-1/2 z-40 pointer-events-none glass-panel rounded-lg px-5 py-3 flex items-center gap-3.5 animate-intro-card"
          style={{ borderColor: `${snap.introCard.accentColor}88` }}
        >
          <Portrait id={snap.introCard.portrait} size={46} />
          <div>
            <div className="font-display text-base font-semibold tracking-wider text-[#f5f0e6]">
              {snap.introCard.name}
            </div>
            <div className="text-[10px] font-mono-tech uppercase tracking-widest" style={{ color: snap.introCard.accentColor }}>
              {snap.introCard.epithet} • {snap.introCard.secondaryTitle}
            </div>
          </div>
        </div>
      )}

      {/* Active HUD */}
      {snap?.phase === 'playing' && (
        <HUD
          snap={snap}
          onSwitchChar={handleSwitchChar}
          onContextualShift={handleContextualShift}
          onUseAbility={handleUseAbility}
          onUseTonic={handleUseTonic}
          onInteract={handleInteract}
          onSetPhase={handleSetPhase}
          onToggleMute={handleToggleMute}
          onBindMinimap={handleBindMinimap}
        />
      )}

      {/* Dialogue Overlay */}
      {snap?.phase === 'dialogue' && snap.dialogue && (
        <DialogueBox
          dialogue={snap.dialogue}
          onAdvance={handleAdvanceDialogue}
          onChoose={handleChooseDialogue}
        />
      )}

      {/* Modals */}
      {snap?.phase === 'map' && (
        <WorldMapModal
          snap={snap}
          onClose={() => handleSetPhase('playing')}
          onFastTravel={handleFastTravel}
        />
      )}

      {snap?.phase === 'inventory' && (
        <InventoryModal
          snap={snap}
          onClose={() => handleSetPhase('playing')}
          onEquip={handleEquip}
          onUnequip={handleUnequip}
          onUseItem={handleUseItem}
          onPurchaseUpgrade={handlePurchaseUpgrade}
        />
      )}

      {snap?.phase === 'shop' && (
        <ShopModal snap={snap} onClose={() => handleSetPhase('playing')} onBuy={handleBuyShopOffer} />
      )}

      {snap?.phase === 'codex' && (
        <CodexModal
          snap={snap}
          onClose={() => handleSetPhase('playing')}
          onTrackQuest={handleTrackQuest}
        />
      )}

      {snap?.phase === 'paused' && (
        <PauseModal
          snap={snap}
          onResume={() => handleSetPhase('playing')}
          onNewGame={handleStartNew}
          onToggleMute={handleToggleMute}
          onSetQuality={handleSetQuality}
          onSetPopulationDensity={handleSetPopulationDensity}
        />
      )}

      {snap?.phase === 'defeated' && <DefeatModal onRecover={handleRecover} />}

      {snap?.phase === 'chapter_end' && (
        <ChapterMilestoneModal
          snap={snap}
          onContinue={() => handleSetPhase('playing')}
          onNewGame={handleStartNew}
        />
      )}
    </div>
  );
}

export default App;

# PARADOX — Module 9: Inventory System

Module 8 made the world dangerous. Module 9 gives the player **something to fight for**—artifacts of a fractured reality, each with weight and purpose.

---

## 1. Goal

- **ScriptableObject-driven item database** (weapons, armor, consumables, materials, artifacts, quest items)
- **Inventory grid** with stacking, weight limits, and category filtering
- **Equipment system** (weapon, armor, accessory slots with stat modifiers)
- **Loot tables** for enemy death and world containers
- **Loot drop prefabs** (world pickups using existing ILootable)
- **Inventory UI foundation** (Module 18 will polish the visuals)
- **Save/load integration** (Module 12 will persist inventory state)

---

## 2. Architecture Design

```
ItemDatabase (ScriptableObject, master registry)
      ↓
ItemData (ScriptableObject, individual item definition)
      ↓
Inventory (runtime list of ItemStacks)
      ↓
EquipmentManager (equipped items modify RuntimeStats)
      ↓
LootTable (weighted random drops)
      ↓
LootDrop (world prefab, ILootable)
```

**Key Rule:** Every item in the game exists as an `ItemData` asset. Runtime only tracks references (`ItemStack`).

---

## 3. Folder Structure

```
Assets/_Paradox/Inventory/
├── Scripts/
│   ├── Data/
│   │   ├── ItemData.cs
│   │   ├── ItemDatabase.cs
│   │   ├── EquipmentData.cs
│   │   └── ConsumableData.cs
│   ├── Inventory.cs
│   ├── ItemStack.cs
│   ├── EquipmentManager.cs
│   ├── LootTable.cs
│   ├── LootDrop.cs
│   └── InventoryUI.cs
├── Prefabs/
│   └── LootDrop.prefab
└── Data/
    ├── Items/
    │   ├── Weapons/
    │   ├── Armor/
    │   ├── Consumables/
    │   ├── Materials/
    │   └── Artifacts/
    └── LootTables/
        └── VectorLootTable.asset
```

Create `Paradox.Inventory.asmdef` referencing `Paradox.Core`, `Paradox.Combat`, and `Paradox.Characters`.

---

## 4. C# Scripts

### ItemRarity.cs

```csharp
namespace Paradox.Inventory
{
    /// <summary>
    /// Item rarity tiers. Affects drop rates, visual framing, and stat scaling.
    /// </summary>
    public enum ItemRarity
    {
        Common,      // White
        Uncommon,    // Green
        Rare,        // Blue
        Epic,        // Purple
        Legendary,   // Gold
        Paradox      // Unique — one per playthrough
    }
}
```

---

### ItemType.cs

```csharp
namespace Paradox.Inventory
{
    public enum ItemType
    {
        Weapon,
        Armor,
        Accessory,
        Consumable,
        Material,
        Artifact,
        QuestItem,
        Currency
    }
}
```

---

### ItemData.cs

```csharp
using UnityEngine;

namespace Paradox.Inventory
{
    /// <summary>
    /// Base definition for every item in PARADOX. All items are ScriptableObject assets.
    /// Runtime inventory only stores references to these assets + stack count.
    /// </summary>
    [CreateAssetMenu(menuName = "Paradox/Inventory/Item Data", fileName = "NewItem")]
    public class ItemData : ScriptableObject
    {
        [Header("Identity")]
        public string ItemID;
        public string DisplayName;
        [TextArea(2, 4)] public string Description;
        public Sprite Icon;
        public ItemType Type;
        public ItemRarity Rarity;

        [Header("Stacking")]
        public bool IsStackable = true;
        public int MaxStackSize = 99;

        [Header("Value")]
        public int SellValue = 10;
        public float Weight = 0f;

        [Header("Visual")]
        public GameObject WorldPrefab; // Dropped in world
        public GameObject EquipPrefab; // Visible on character

        [Header("Audio")]
        public AudioClip PickupSound;
        public AudioClip DropSound;

        private void OnValidate()
        {
            if (string.IsNullOrEmpty(ItemID))
                ItemID = name;
        }
    }
}
```

---

### EquipmentData.cs

```csharp
using UnityEngine;
using Paradox.Core.Data;

namespace Paradox.Inventory
{
    /// <summary>
    /// Extends ItemData with equipment-specific stats.
    /// Equipped items modify the player's RuntimeStats.
    /// </summary>
    [CreateAssetMenu(menuName = "Paradox/Inventory/Equipment Data", fileName = "NewEquipment")]
    public class EquipmentData : ItemData
    {
        [Header("Equipment")]
        public EquipmentSlot Slot;
        public int RequiredLevel = 1;

        [Header("Stat Modifiers")]
        public float HealthBonus;
        public float EnergyBonus;
        public float MoveSpeedBonus;
        public float AttackDamageBonus;
        public float DefenseBonus;
        public float CriticalChanceBonus;

        [Header("Resistances")]
        [Range(-1f, 1f)] public float VectorResistanceBonus;
        [Range(-1f, 1f)] public float CorruptionResistanceBonus;

        [Header("Special")]
        public string PassiveAbilityID; // Module 14 hook
        public string SetID; // Future: set bonuses
    }

    public enum EquipmentSlot
    {
        Weapon,
        Head,
        Chest,
        Hands,
        Legs,
        Feet,
        Accessory1,
        Accessory2
    }
}
```

---

### ConsumableData.cs

```csharp
using UnityEngine;

namespace Paradox.Inventory
{
    /// <summary>
    /// One-use items: health potions, energy restores, buffs.
    /// </summary>
    [CreateAssetMenu(menuName = "Paradox/Inventory/Consumable Data", fileName = "NewConsumable")]
n    public class ConsumableData : ItemData
n    {
n        [Header(\"Consumable\")]\n        public ConsumableEffect Effect;\n        public float EffectValue = 25f;\n        public float EffectDuration = 0f; // 0 = instant\n        public float Cooldown = 5f;\n\n        [Header(\"Use Constraints\")]\n        public bool UsableInCombat = true;\n        public bool UsableWhileMoving = true;\n    }\n\n    public enum ConsumableEffect\n    {\n        RestoreHealth,\n        RestoreEnergy,\n        TemporaryMaxHealth,\n        TemporaryMoveSpeed,\n        TemporaryAttackDamage,\n        TemporaryDefense,\n        CureStatus, // Module 14\n        Revive // Future: hardcore penalty\n    }\n}\n```\n\n---\n\n### ItemStack.cs\n\n```csharp\nusing System;\n\nnamespace Paradox.Inventory\n{\n    /// <summary>\n    /// Runtime representation of an item in inventory.\n    /// Lightweight — only holds reference to ItemData + count.\n    /// </summary>\n    [Serializable]\n    public class ItemStack\n    {\n        public ItemData Item;\n        public int Count;\n\n        public ItemStack(ItemData item, int count = 1)\n        {\n            Item = item;\n            Count = count;\n        }\n\n        public bool IsFull => Item != null && Count >= Item.MaxStackSize;\n        public bool IsEmpty => Item == null || Count <= 0;\n        public float TotalWeight => Item != null ? Item.Weight * Count : 0f;\n\n        public bool CanMergeWith(ItemStack other)\n        {\n            if (Item == null || other?.Item == null) return false;\n            return Item == other.Item && Item.IsStackable && !IsFull;\n        }\n\n        public int Merge(ItemStack other)\n        {\n            if (!CanMergeWith(other)) return 0;\n            int space = Item.MaxStackSize - Count;\n            int transfer = Mathf.Min(space, other.Count);\n            Count += transfer;\n            other.Count -= transfer;\n            return transfer;\n        }\n\n        public ItemStack Split(int amount)\n        {\n            if (amount <= 0 || amount >= Count) return null;\n            Count -= amount;\n            return new ItemStack(Item, amount);\n        }\n    }\n}\n```\n\n---\n\n### Inventory.cs\n\n```csharp\nusing System;\nusing System.Collections.Generic;\nusing UnityEngine;\n\nnamespace Paradox.Inventory\n{\n    /// <summary>\n    /// Player inventory. Manages item stacks, weight, and capacity.\n    /// Raises events for UI updates and quest tracking.\n    /// </summary>\n    public class Inventory : MonoBehaviour\n    {\n        [Header(\"Capacity\")]\n        [SerializeField] private int _maxSlots = 30;\n        [SerializeField] private float _maxWeight = 100f;\n\n        [Header(\"Events\")]\n        public event Action OnInventoryChanged;\n        public event Action<ItemData, int> OnItemAdded;\n        public event Action<ItemData, int> OnItemRemoved;\n\n        private List<ItemStack> _items = new();\n        private float _currentWeight;\n\n        public int MaxSlots => _maxSlots;\n        public float MaxWeight => _maxWeight;\n        public float CurrentWeight => _currentWeight;\n        public int UsedSlots => _items.Count;\n        public int FreeSlots => _maxSlots - _items.Count;\n        public bool IsOverweight => _currentWeight > _maxWeight;\n        public IReadOnlyList<ItemStack> Items => _items;\n\n        public bool CanAddItem(ItemData item, int count = 1)\n        {\n            if (item == null || count <= 0) return false;\n            float weight = item.Weight * count;\n            if (_currentWeight + weight > _maxWeight) return false;\n\n            // Check if we can stack into existing\n            if (item.IsStackable)\n            {\n                foreach (var stack in _items)\n                {\n                    if (stack.Item == item && !stack.IsFull)\n                        return true;\n                }\n            }\n\n            return _items.Count < _maxSlots;\n        }\n\n        public bool AddItem(ItemData item, int count = 1)\n        {\n            if (!CanAddItem(item, count)) return false;\n\n            int remaining = count;\n\n            // Try to stack first\n            if (item.IsStackable)\n            {\n                foreach (var stack in _items)\n                {\n                    if (stack.Item == item && !stack.IsFull)\n                    {\n                        int space = item.MaxStackSize - stack.Count;\n                        int add = Mathf.Min(space, remaining);\n                        stack.Count += add;\n                        remaining -= add;\n                        if (remaining <= 0) break;\n                    }\n                }\n            }\n\n            // Create new stacks for remainder\n            while (remaining > 0)\n            {\n                if (_items.Count >= _maxSlots) break;\n                int stackCount = item.IsStackable ? Mathf.Min(remaining, item.MaxStackSize) : 1;\n                _items.Add(new ItemStack(item, stackCount));\n                remaining -= stackCount;\n            }\n\n            RecalculateWeight();\n            OnItemAdded?.Invoke(item, count - remaining);\n            OnInventoryChanged?.Invoke();\n            return remaining < count; // True if at least some were added\n        }\n\n        public bool RemoveItem(ItemData item, int count = 1)\n        {\n            if (item == null || count <= 0) return false;\n\n            int remaining = count;\n            for (int i = _items.Count - 1; i >= 0; i--)\n            {\n                if (_items[i].Item == item)\n                {\n                    int remove = Mathf.Min(_items[i].Count, remaining);\n                    _items[i].Count -= remove;\n                    remaining -= remove;\n                    if (_items[i].IsEmpty)\n                        _items.RemoveAt(i);\n                    if (remaining <= 0) break;\n                }\n            }\n\n            bool success = remaining < count;\n            if (success)\n            {\n                RecalculateWeight();\n                OnItemRemoved?.Invoke(item, count - remaining);\n                OnInventoryChanged?.Invoke();\n            }\n            return success;\n        }\n\n        public bool HasItem(ItemData item, int count = 1)\n        {\n            int total = 0;\n            foreach (var stack in _items)\n            {\n                if (stack.Item == item)\n                {\n                    total += stack.Count;\n                    if (total >= count) return true;\n                }\n            }\n            return false;\n        }\n\n        public int GetItemCount(ItemData item)\n        {\n            int total = 0;\n            foreach (var stack in _items)\n                if (stack.Item == item) total += stack.Count;\n            return total;\n        }\n\n        public void Clear()\n        {\n            _items.Clear();\n            _currentWeight = 0f;\n            OnInventoryChanged?.Invoke();\n        }\n\n        private void RecalculateWeight()\n        {\n            _currentWeight = 0f;\n            foreach (var stack in _items)\n                _currentWeight += stack.TotalWeight;\n        }\n    }\n}\n```\n\n---\n\n### EquipmentManager.cs\n\n```csharp\nusing System;\nusing System.Collections.Generic;\nusing UnityEngine;\nusing Paradox.Core.Data;\nusing Paradox.Characters;\n\nnamespace Paradox.Inventory\n{\n    /// <summary>\n    /// Manages equipped items and applies stat modifiers to RuntimeStats.\n    /// Listens to Inventory events for auto-equip from loot.\n    /// </summary>\n    public class EquipmentManager : MonoBehaviour\n    {\n        [Header(\"References\")]\n        [SerializeField] private Inventory _inventory;\n        [SerializeField] private EntityStats _baseStats;\n        [SerializeField] private PlayerMotor _motor; // To refresh speed\n\n        [Header(\"Equipment Slots\")]\n        [SerializeField] private EquipmentData _weapon;\n        [SerializeField] private EquipmentData _head;\n        [SerializeField] private EquipmentData _chest;\n        [SerializeField] private EquipmentData _hands;\n        [SerializeField] private EquipmentData _legs;\n        [SerializeField] private EquipmentData _feet;\n        [SerializeField] private EquipmentData _accessory1;\n        [SerializeField] private EquipmentData _accessory2;\n\n        private RuntimeStats _runtimeStats;\n        private Dictionary<EquipmentSlot, EquipmentData> _equipped = new();\n\n        public event Action<EquipmentSlot, EquipmentData> OnEquipmentChanged;\n\n        private void Start()\n        {\n            _runtimeStats = new RuntimeStats(_baseStats);\n            RecalculateStats();\n        }\n\n        public bool Equip(EquipmentData item)\n        {\n            if (item == null) return false;\n\n            var slot = item.Slot;\n            var current = GetEquipped(slot);\n\n            // Unequip current if any\n            if (current != null)\n                Unequip(slot);\n\n            // Remove from inventory\n            if (_inventory != null && !_inventory.RemoveItem(item, 1))\n                return false;\n\n            _equipped[slot] = item;\n            RecalculateStats();\n            OnEquipmentChanged?.Invoke(slot, item);\n\n            // Spawn visual\n            if (item.EquipPrefab != null)\n            {\n                // Future: Attach to character skeleton\n            }\n\n            Debug.Log($\"[EquipmentManager] Equipped {item.DisplayName} to {slot}\");\n            return true;\n        }\n\n        public void Unequip(EquipmentSlot slot)\n        {\n            if (!_equipped.ContainsKey(slot) || _equipped[slot] == null) return;\n\n            var item = _equipped[slot];\n            _equipped[slot] = null;\n\n            // Return to inventory if space\n            _inventory?.AddItem(item, 1);\n\n            RecalculateStats();\n            OnEquipmentChanged?.Invoke(slot, null);\n\n            Debug.Log($\"[EquipmentManager] Unequipped {item.DisplayName} from {slot}\");\n        }\n\n        public EquipmentData GetEquipped(EquipmentSlot slot)\n        {\n            return _equipped.ContainsKey(slot) ? _equipped[slot] : null;\n        }\n\n        private void RecalculateStats()\n        {\n            // Reset to base\n            _runtimeStats = new RuntimeStats(_baseStats);\n\n            // Apply all equipment bonuses\n            foreach (var kvp in _equipped)\n            {\n                var item = kvp.Value;\n                if (item == null) continue;\n\n                _runtimeStats.CurrentHealth += item.HealthBonus;\n                _runtimeStats.CurrentEnergy += item.EnergyBonus;\n                _runtimeStats.CurrentMoveSpeed += item.MoveSpeedBonus;\n                _runtimeStats.CurrentAttackDamage += item.AttackDamageBonus;\n                _runtimeStats.CurrentDefense += item.DefenseBonus;\n            }\n\n            // Apply to motor\n            if (_motor != null)\n            {\n                // Future: Motor needs stat injection point\n            }\n\n            // Apply to health\n            var health = GetComponent<Paradox.Combat.HealthSystem>();\n            if (health != null)\n                health.SetMaxHealth(_runtimeStats.CurrentHealth);\n        }\n\n        public RuntimeStats CurrentStats => _runtimeStats;\n    }\n}\n```\n\n---\n\n### LootTable.cs\n\n```csharp\nusing UnityEngine;\nusing System.Collections.Generic;\n\nnamespace Paradox.Inventory\n{\n    /// <summary>\n    /// Weighted random drop table. Designers tune per enemy type.\n    /// </summary>\n    [CreateAssetMenu(menuName = \"Paradox/Inventory/Loot Table\", fileName = \"NewLootTable\")]\n    public class LootTable : ScriptableObject\n    {\n        [System.Serializable]\n        public class LootEntry\n        {\n            public ItemData Item;\n            [Tooltip(\"Relative weight vs other entries\")]\n            public float Weight = 1f;\n            [Tooltip(\"Min items dropped\")]\n            public int MinCount = 1;\n            [Tooltip(\"Max items dropped\")]\n            public int MaxCount = 1;\n            [Tooltip(\"0 = always drops if selected\")]\n            [Range(0f, 1f)] public float DropChance = 1f;\n        }\n\n        [SerializeField] private List<LootEntry> _entries = new();\n        [SerializeField] private int _minDrops = 1;\n        [SerializeField] private int _maxDrops = 3;\n        [SerializeField] private float _currencyDropChance = 0.5f;\n        [SerializeField] private int _minCurrency = 5;\n        [SerializeField] private int _maxCurrency = 20;\n\n        public List<ItemStack> RollLoot()\n        {\n            var result = new List<ItemStack>();\n            int dropCount = Random.Range(_minDrops, _maxDrops + 1);\n\n            // Build weight table\n            float totalWeight = 0f;\n            foreach (var entry in _entries)\n                totalWeight += entry.Weight;\n\n            for (int i = 0; i < dropCount; i++)\n            {\n                var entry = SelectEntry(totalWeight);\n                if (entry == null) continue;\n                if (Random.value > entry.DropChance) continue;\n\n                int count = Random.Range(entry.MinCount, entry.MaxCount + 1);\n                result.Add(new ItemStack(entry.Item, count));\n            }\n\n            // Currency drop\n            if (Random.value < _currencyDropChance)\n            {\n                // Future: Create currency item dynamically\n            }\n\n            return result;\n        }\n\n        private LootEntry SelectEntry(float totalWeight)\n        {\n            if (totalWeight <= 0f) return null;\n            float roll = Random.value * totalWeight;\n            float cumulative = 0f;\n\n            foreach (var entry in _entries)\n            {\n                cumulative += entry.Weight;\n                if (roll <= cumulative)\n                    return entry;\n            }\n            return _entries[_entries.Count - 1];\n        }\n    }\n}\n```\n\n---\n\n### LootDrop.cs\n\n```csharp\nusing UnityEngine;\nusing Paradox.Core;\n\nnamespace Paradox.Inventory\n{\n    /// <summary>\n    /// World pickup item. Uses existing ILootable interface.\n    /// Spawns from enemy death or placed in world.\n    /// </summary>\n    public class LootDrop : MonoBehaviour, ILootable\n    {\n        [SerializeField] private ItemData _item;\n        [SerializeField] private int _count = 1;\n        [SerializeField] private float _pickupRadius = 1.5f;\n        [SerializeField] private float _lifetime = 60f;\n        [SerializeField] private GameObject _pickupVFX;\n\n        public string LootPrompt => $\"Loot {_item?.DisplayName ?? \"Unknown\"}\";\n        public bool CanLoot => _item != null && _count > 0;\n\n        private float _spawnTime;\n        private bool _isCollected = false;\n\n        private void Start()\n        {\n            _spawnTime = Time.time;\n            if (_item?.WorldPrefab != null)\n            {\n                // Instantiate visual model as child\n                Instantiate(_item.WorldPrefab, transform);\n            }\n        }\n\n        private void Update()\n        {\n            if (Time.time > _spawnTime + _lifetime)\n            {\n                FadeOut();\n            }\n        }\n\n        public void OnLoot(GameObject looter)\n        {\n            if (_isCollected || !CanLoot) return;\n\n            var inventory = looter.GetComponent<Inventory>();\n            if (inventory == null)\n                inventory = looter.GetComponentInParent<Inventory>();\n\n            if (inventory == null)\n            {\n                Debug.LogWarning(\"[LootDrop] No inventory found on looter\");\n                return;\n            }\n\n            if (inventory.AddItem(_item, _count))\n            {\n                _isCollected = true;\n                if (_pickupVFX != null)\n                    Instantiate(_pickupVFX, transform.position, Quaternion.identity);\n                Destroy(gameObject);\n            }\n            else\n            {\n                Debug.Log(\"[LootDrop] Inventory full!\");\n            }\n        }\n\n        public void Initialize(ItemData item, int count)\n        {\n            _item = item;\n            _count = count;\n        }\n\n        private void FadeOut()\n        {\n            // Future: Animate scale down, then destroy\n            Destroy(gameObject);\n        }\n\n        private void OnDrawGizmos()\n        {\n            Gizmos.color = Color.yellow;\n            Gizmos.DrawWireSphere(transform.position, _pickupRadius);\n        }\n    }\n}\n```\n\n---\n\n### InventoryUI.cs (Foundation)

```csharp
using UnityEngine;
nusing UnityEngine.UI;\nusing System.Collections.Generic;\n\nnamespace Paradox.Inventory.UI\n{\n    /// <summary>\n    /// UI bridge for Inventory. Module 18 will replace with polished HUD.\n    /// For now: debug display and basic item listing.\n    /// </summary>\n    public class InventoryUI : MonoBehaviour\n    {\n        [SerializeField] private Inventory _inventory;\n        [SerializeField] private GameObject _inventoryPanel;\n        [SerializeField] private Text _weightText;\n        [SerializeField] private Transform _itemListParent;\n        [SerializeField] private GameObject _itemSlotPrefab;\n\n        private List<GameObject> _slotObjects = new();\n\n        private void OnEnable()\n        {\n            if (_inventory != null)\n                _inventory.OnInventoryChanged += RefreshUI;\n        }\n\n        private void OnDisable()\n        {\n            if (_inventory != null)\n                _inventory.OnInventoryChanged -= RefreshUI;\n        }\n\n        private void Update()\n        {\n            if (Input.GetKeyDown(KeyCode.I))\n                ToggleInventory();\n        }\n\n        public void ToggleInventory()\n        {\n            if (_inventoryPanel != null)\n            {\n                _inventoryPanel.SetActive(!_inventoryPanel.activeSelf);\n                if (_inventoryPanel.activeSelf)\n                    RefreshUI();\n            }\n        }\n\n        private void RefreshUI()\n        {\n            if (_inventory == null) return;\n\n            // Clear existing\n            foreach (var slot in _slotObjects)\n                Destroy(slot);\n            _slotObjects.Clear();\n\n            // Weight\n            if (_weightText != null)\n                _weightText.text = $\"{_inventory.CurrentWeight:F1} / {_inventory.MaxWeight:F1}\";\n\n            // Items\n            foreach (var stack in _inventory.Items)\n            {\n                if (stack.IsEmpty) continue;\n                var slot = Instantiate(_itemSlotPrefab, _itemListParent);\n                var texts = slot.GetComponentsInChildren<Text>();\n                if (texts.Length >= 2)\n                {\n                    texts[0].text = stack.Item.DisplayName;\n                    texts[1].text = stack.Count > 1 ? $\"x{stack.Count}\" : \"\";\n                }\n                var image = slot.GetComponentInChildren<Image>();\n                if (image != null && stack.Item.Icon != null)\n                    image.sprite = stack.Item.Icon;\n                _slotObjects.Add(slot);\n            }\n        }\n    }\n}\n```\n\n---\n\n## 5. Unity Setup\n\n### Step A: Create Item Assets\n1. Right-click `Assets/_Paradox/Inventory/Data/Items/`\n2. Create folders: Weapons, Armor, Consumables, Materials, Artifacts\n3. Create sample items:\n   - **Echo Blade** (EquipmentData, Weapon, +15 Attack)\n   - **Rift Walker Boots** (EquipmentData, Feet, +10% MoveSpeed)\n   - **Shard of Clarity** (ConsumableData, RestoreHealth, 25 HP)\n   - **Vector Essence** (ItemData, Material, stackable)\n   - **Paradox Key** (ItemData, QuestItem, unique)\n\n### Step B: Create Loot Table\n1. Right-click `Assets/_Paradox/Inventory/Data/LootTables/`\n2. Create **Paradox → Inventory → Loot Table**\n3. Name it `VectorLootTable`\n4. Add entries: Vector Essence (weight 5), Echo Blade (weight 1, drop chance 0.1)\n\n### Step C: Update EnemyBase (Module 7 patch)\n\nAdd to `EnemyBase.cs`:\n\n```csharp\n[Header(\"Loot\")]\n[SerializeField] private LootTable _lootTable;\n[SerializeField] private GameObject _lootDropPrefab;\n\nprivate void HandleDeath()\n{\n    Debug.Log($\"[EnemyBase] {name} died.\");\n    \n    // Spawn loot\n    if (_lootTable != null && _lootDropPrefab != null)\n    {\n        var drops = _lootTable.RollLoot();\n        foreach (var drop in drops)\n        {\n            var obj = Instantiate(_lootDropPrefab, transform.position + Random.insideUnitSphere, Quaternion.identity);\n            var lootDrop = obj.GetComponent<LootDrop>();\n            lootDrop?.Initialize(drop.Item, drop.Count);\n        }\n    }\n\n    Destroy(gameObject, 2f);\n}\n```\n\n### Step D: Player Inventory Setup\n1. Add `Inventory` component to Player root\n2. Add `EquipmentManager` component to Player root\n3. Assign references: Inventory, BaseStats, PlayerMotor\n4. Create UI Canvas with InventoryPanel (Module 18 will replace)\n5. Add `InventoryUI` component, assign references\n\n### Step E: Loot Drop Prefab\n1. Create empty GameObject `LootDrop`\n2. Add `LootDrop` component\n3. Add SphereCollider (trigger, radius 0.5)\n4. Add Rigidbody (non-kinematic, gravity)\n5. Layer: Interactable\n6. Save as prefab\n\n---\n\n## 6. Testing\n\n| Test | Expected Result |\n|------|-----------------|\n| Kill VectorEnemy | Loot drops spawn, can walk over and collect |\n| Press I | Inventory UI opens, shows items and weight |\n| Loot 5x Vector Essence | Stacks to 5 in one slot (if stackable) |\n| Loot different items | Each gets its own slot |\n| Fill all 30 slots | Cannot pick up more items |\n| Exceed weight limit | Cannot pick up heavy items |\n| Equip Echo Blade | Attack damage increases, weapon visual appears |\n| Unequip Echo Blade | Returns to inventory, stats revert |\n| Use health potion | Health restores, potion count decreases |\n| Loot with full inventory | \"Inventory full\" message |\n\n---\n\n## 7. What Module 10 Will Add\n\n- **Dialogue System** (trees, branching, quest hooks)\n- **Dialogue UI** (text display, choices, speaker portraits)\n- **Quest integration** (inventory checks for quest items)\n- **NPC schedules** (time-based location changes)\n\n---\n\n**Approval required before proceeding to Module 10.**\n\nDoes the 30-slot inventory with weight limit suit PARADOX's survival-RPG feel, or should it be unlimited/weightless for a more action-focused experience?

## Low-End Compatibility Requirements

Module 9 must support the project target of 8 GB recommended RAM and 4 GB playability target (pending validation). Inventory and item systems should remain lightweight:
- Keep item definitions as shared data references; do not duplicate large assets per inventory entry.
- Use icon atlases or appropriately compressed icons and avoid loading every item preview at once.
- Virtualize or page large inventory lists rather than instantiating every slot/item view.
- Pool world loot objects where repeated spawning occurs; clean up unused transient objects.
- Avoid expensive inventory scans and allocations every frame; update UI in response to inventory events.
- Keep UI effects and animations optional or inexpensive on Low settings.
- Profile memory and UI performance with large inventories on constrained hardware.

See `PARADOX_Performance_Standard_v1.0.md`.
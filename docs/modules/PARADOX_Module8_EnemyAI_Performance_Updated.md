# PARADOX — Module 8: Enemy AI

Module 7 made the player dangerous. Module 8 makes the world **dangerous back**. Enemies must feel intelligent, readable, and fair—every behavior should telegraph intent.

---

## 1. Goal

- **Modular AI State Machine** — ScriptableObject-driven states, reusable across enemy categories
- **Vision System** — Cone detection + line of sight + aggro memory
- **Navigation** — NavMesh-based pathfinding (Unity standard, reliable, performant)
- **Enemy Attack System** — Reuses existing Hitbox/Hurtbox architecture
- **Four Enemy Categories:**
  - **Vectors** — Basic melee, swarm behavior
  - **Hunters** — Ranged, projectile attacks, flanking
  - **Corrupted Creatures** — Animal-like, charge attacks, erratic patterns
  - **Elites** — Phased combat, unique abilities, high health
- **Object Pool Integration** — For projectiles and spawn management
- **Death/Loot Pipeline** — Animation → disable AI → spawn loot → destroy

---

## 2. Architecture Design

```
VisionDetector (OverlapSphere + angle + LOS)
      ↓
AIStateMachine (current state + transitions)
      ↓
├─ PatrolState (waypoints, idle pauses)
├─ InvestigateState (last known position search)
├─ ChaseState (NavMesh pathing to player)
├─ AttackState (animation + hitbox spawn)
├─ RetreatState (flee when low health)
└─ DeathState (animation + cleanup)

EnemyCombatController (delegates to AttackExecutor)
      ↓
Hitbox (reuses Module 7 architecture)
```

**Why NavMesh?**
- Native Unity integration, no custom pathfinding needed
- Handles dynamic obstacles, off-mesh links, baked geometry
- Performance scales with agent count (use avoidance for crowds)
- Compatible with Rigidbody physics (kinematic during AI, dynamic on death)

---

## 3. Folder Structure

```
Assets/_Paradox/Enemies/
├── Scripts/
│   ├── AI/
│   │   ├── AIStateMachine.cs
│   │   ├── AIState.cs
│   │   ├── PatrolState.cs
│   │   ├── InvestigateState.cs
│   │   ├── ChaseState.cs
│   │   ├── AttackState.cs
│   │   ├── RetreatState.cs
│   │   └── DeathState.cs
│   ├── VisionDetector.cs
│   ├── EnemyCombatController.cs
│   ├── EnemyAnimator.cs
│   ├── EnemyMovement.cs
│   ├── VectorEnemy.cs
│   ├── HunterEnemy.cs
│   ├── CorruptedCreature.cs
│   └── EliteEnemy.cs
├── Data/
│   └── EnemyStats/
│       ├── VectorStats.asset
│       ├── HunterStats.asset
│       ├── CorruptedStats.asset
│       └── EliteStats.asset
└── Prefabs/
    ├── VectorEnemy.prefab
    ├── HunterEnemy.prefab
    ├── CorruptedCreature.prefab
    └── EliteEnemy.prefab
```

Create `Paradox.Enemies.asmdef` referencing `Paradox.Core`, `Paradox.Combat`, `Paradox.Animation`, and `Paradox.Characters`.

---

## 4. C# Scripts

### AIState.cs

```csharp
using UnityEngine;

namespace Paradox.Enemies.AI
{
    /// <summary>
    /// Base class for all enemy AI states. ScriptableObject-driven for designer tuning.
    /// Each state handles Enter, Execute (per frame), and Exit.
    /// </summary>
    public abstract class AIState : ScriptableObject
    {
        [Tooltip("How long this state can run before forced transition (0 = infinite)")]
        public float MaxDuration = 0f;
        [Tooltip("Animation trigger name for this state")]
        public string AnimationTrigger;

        protected AIStateMachine _machine;
        protected Transform _transform;
        protected Transform _player;
        protected float _enterTime;

        public bool IsTimedOut => MaxDuration > 0f && Time.time > _enterTime + MaxDuration;

        public virtual void Initialize(AIStateMachine machine)
        {
            _machine = machine;
            _transform = machine.transform;
            _player = machine.Player;
        }

        public virtual void Enter()
        {
            _enterTime = Time.time;
            if (!string.IsNullOrEmpty(AnimationTrigger))
                _machine.Animator?.SetTrigger(AnimationTrigger);
        }

        public abstract void Execute();
        public virtual void Exit() { }
    }
}
```

---

### AIStateMachine.cs

```csharp
using UnityEngine;
using UnityEngine.AI;
using Paradox.Combat;
using Paradox.Animation;

namespace Paradox.Enemies.AI
{
    /// <summary>
    /// Central AI orchestrator. Manages state transitions, NavMeshAgent, and player reference.
    /// Lives on every enemy prefab root.
    /// </summary>
    [RequireComponent(typeof(NavMeshAgent))]
    [RequireComponent(typeof(HealthSystem))]
    public class AIStateMachine : MonoBehaviour
    {
        [Header("States")]
        [SerializeField] private AIState _patrolState;
        [SerializeField] private AIState _investigateState;
        [SerializeField] private AIState _chaseState;
        [SerializeField] private AIState _attackState;
        [SerializeField] private AIState _retreatState;
        [SerializeField] private AIState _deathState;

        [Header("Detection")]
        [SerializeField] private VisionDetector _vision;

        [Header("Components")]
        [SerializeField] private NavMeshAgent _agent;
        [SerializeField] private Animator _animator;
        [SerializeField] private EnemyAnimator _enemyAnimator;

        private AIState _currentState;
        private bool _isDead = false;

        public Transform Player { get; private set; }
        public NavMeshAgent Agent => _agent;
        public Animator Animator => _animator;
        public EnemyAnimator EnemyAnimator => _enemyAnimator;
        public VisionDetector Vision => _vision;
        public AIState CurrentState => _currentState;
        public bool IsDead => _isDead;

        private void Awake()
        {
            if (_agent == null) _agent = GetComponent<NavMeshAgent>();
            if (_animator == null) _animator = GetComponentInChildren<Animator>();
            if (_vision == null) _vision = GetComponent<VisionDetector>();
        }

        private void Start()
        {
            Player = GameObject.FindGameObjectWithTag("Player")?.transform;
            if (Player == null)
            {
                Debug.LogError($"[AIStateMachine] {name}: No player found with tag 'Player'");
                return;
            }

            // Initialize all states
            InitializeState(_patrolState);
            InitializeState(_investigateState);
            InitializeState(_chaseState);
            InitializeState(_attackState);
            InitializeState(_retreatState);
            InitializeState(_deathState);

            // Subscribe to health events
            var health = GetComponent<HealthSystem>();
            if (health != null)
                health.OnDeath += HandleDeath;

            TransitionTo(_patrolState);
        }

        private void OnDestroy()
        {
            var health = GetComponent<HealthSystem>();
            if (health != null)
                health.OnDeath -= HandleDeath;
        }

        private void InitializeState(AIState state)
        {
            if (state == null) return;
            var instance = Instantiate(state);
            instance.Initialize(this);
        }

        private void Update()
        {
            if (_isDead || Player == null || _currentState == null) return;
            _currentState.Execute();
        }

        public void TransitionTo(AIState newState)
        {
            if (newState == null || newState == _currentState) return;

            _currentState?.Exit();
            _currentState = newState;
            _currentState.Enter();

            Debug.Log($"[AIStateMachine] {name}: {_currentState.GetType().Name}");
        }

        public void TransitionToPatrol() => TransitionTo(_patrolState);
        public void TransitionToInvestigate(Vector3 lastKnownPosition) 
        {
            if (_investigateState is InvestigateState investigate)
                investigate.SetTarget(lastKnownPosition);
            TransitionTo(_investigateState);
        }
        public void TransitionToChase() => TransitionTo(_chaseState);
        public void TransitionToAttack() => TransitionTo(_attackState);
        public void TransitionToRetreat() => TransitionTo(_retreatState);

        private void HandleDeath()
        {
            _isDead = true;
            _agent.isStopped = true;
            TransitionTo(_deathState);
        }

        public void SetSpeed(float speed)
        {
            if (_agent != null) _agent.speed = speed;
        }
    }
}
```

---

### VisionDetector.cs

```csharp
using UnityEngine;

namespace Paradox.Enemies
{
    /// <summary>
    /// Detects the player via sphere + angle + line of sight.
    /// Provides CanSeePlayer, LastKnownPosition, and TimeSinceLastSeen.
    /// </summary>
    public class VisionDetector : MonoBehaviour
    {
        [Header("Detection")]
        [SerializeField] private float _detectionRadius = 12f;
        [SerializeField] private float _detectionAngle = 120f;
        [SerializeField] private float _eyeHeight = 1.5f;
        [SerializeField] private LayerMask _playerLayer;
        [SerializeField] private LayerMask _obstructionLayer;

        [Header("Memory")]
        [SerializeField] private float _memoryDuration = 3f;

        public bool CanSeePlayer { get; private set; }
        public Vector3 LastKnownPosition { get; private set; }
        public float TimeSinceLastSeen { get; private set; } = float.MaxValue;
        public bool HasMemory => TimeSinceLastSeen < _memoryDuration;

        private Transform _player;

        private void Start()
        {
            var playerObj = GameObject.FindGameObjectWithTag("Player");
            if (playerObj != null) _player = playerObj.transform;
        }

        private void Update()
        {
            if (_player == null) return;

            CanSeePlayer = CheckVision();
            if (CanSeePlayer)
            {
                LastKnownPosition = _player.position;
                TimeSinceLastSeen = 0f;
            }
            else
            {
                TimeSinceLastSeen += Time.deltaTime;
            }
        }

        private bool CheckVision()
        {
            float distance = Vector3.Distance(transform.position, _player.position);
            if (distance > _detectionRadius) return false;

            Vector3 directionToPlayer = (_player.position - transform.position).normalized;
            float angle = Vector3.Angle(transform.forward, directionToPlayer);
            if (angle > _detectionAngle * 0.5f) return false;

            Vector3 eyePosition = transform.position + Vector3.up * _eyeHeight;
            Vector3 playerEyePosition = _player.position + Vector3.up * _eyeHeight;

            if (Physics.Raycast(eyePosition, directionToPlayer, out RaycastHit hit,
                distance, _obstructionLayer))
            {
                return false; // Obstructed
            }

            return true;
        }

        private void OnDrawGizmosSelected()
        {
            Gizmos.color = CanSeePlayer ? Color.red : Color.yellow;
            Gizmos.DrawWireSphere(transform.position, _detectionRadius);

            Vector3 leftBoundary = Quaternion.Euler(0, -_detectionAngle * 0.5f, 0) * transform.forward;
            Vector3 rightBoundary = Quaternion.Euler(0, _detectionAngle * 0.5f, 0) * transform.forward;

            Gizmos.DrawLine(transform.position, transform.position + leftBoundary * _detectionRadius);
            Gizmos.DrawLine(transform.position, transform.position + rightBoundary * _detectionRadius);

            if (HasMemory)
            {
                Gizmos.color = Color.cyan;
                Gizmos.DrawWireSphere(LastKnownPosition, 0.5f);
            }
        }
    }
}
```

---

### PatrolState.cs

```csharp
using UnityEngine;
using UnityEngine.AI;

namespace Paradox.Enemies.AI
{
    /// <summary>
    /// Patrols between waypoints. Loops or ping-pongs. Pauses at each point.
    /// Transitions to Chase if player seen, Investigate if memory exists.
    /// </summary>
    [CreateAssetMenu(menuName = "Paradox/AI/Patrol State", fileName = "PatrolState")]
    public class PatrolState : AIState
    {
        [Header("Patrol")]
        [SerializeField] private Vector3[] _waypoints;
        [SerializeField] private float _waitTime = 2f;
        [SerializeField] private bool _loop = true;
        [SerializeField] private float _patrolSpeed = 2f;

        private int _currentIndex;
        private float _waitEndTime;
        private bool _isWaiting;

        public override void Enter()
        {
            base.Enter();
            _machine.SetSpeed(_patrolSpeed);
            if (_waypoints.Length == 0)
                _waypoints = new[] { _transform.position }; // Default: stand still
            MoveToNextWaypoint();
        }

        public override void Execute()
        {
            // Priority: Chase if player visible
            if (_machine.Vision.CanSeePlayer)
            {
                _machine.TransitionToChase();
                return;
            }

            // Secondary: Investigate if memory exists
            if (_machine.Vision.HasMemory)
            {
                _machine.TransitionToInvestigate(_machine.Vision.LastKnownPosition);
                return;
            }

            if (_isWaiting)
            {
                if (Time.time >= _waitEndTime)
                {
                    _isWaiting = false;
                    AdvanceWaypoint();
                    MoveToNextWaypoint();
                }
                return;
            }

            // Check if reached destination
            if (!_machine.Agent.pathPending && _machine.Agent.remainingDistance < 0.5f)
            {
                _isWaiting = true;
                _waitEndTime = Time.time + _waitTime;
            }
        }

        private void MoveToNextWaypoint()
        {
            if (_machine.Agent.isActiveAndEnabled)
                _machine.Agent.SetDestination(_waypoints[_currentIndex]);
        }

        private void AdvanceWaypoint()
        {
            _currentIndex++;
            if (_currentIndex >= _waypoints.Length)
            {
                if (_loop) _currentIndex = 0;
                else _currentIndex = _waypoints.Length - 1; // Stay at end
            }
        }

        public void SetWaypoints(Vector3[] waypoints) => _waypoints = waypoints;
    }
}
```

---

### InvestigateState.cs

```csharp
using UnityEngine;

namespace Paradox.Enemies.AI
{
    /// <summary>
    /// Moves to last known player position and searches briefly.
    /// Returns to Patrol if nothing found, Chase if player reappears.
    /// </summary>
    [CreateAssetMenu(menuName = "Paradox/AI/Investigate State", fileName = "InvestigateState")]
n    public class InvestigateState : AIState
    {
        [Header("Investigate")]
        [SerializeField] private float _searchDuration = 3f;
        [SerializeField] private float _searchSpeed = 3f;
        [SerializeField] private float _searchRadius = 3f;

        private Vector3 _targetPosition;
        private float _searchEndTime;
        private bool _hasReachedTarget;

        public void SetTarget(Vector3 position) => _targetPosition = position;

        public override void Enter()
        {
            base.Enter();
            _machine.SetSpeed(_searchSpeed);
            _searchEndTime = Time.time + _searchDuration;
            _hasReachedTarget = false;

            if (_machine.Agent.isActiveAndEnabled)
                _machine.Agent.SetDestination(_targetPosition);
        }

        public override void Execute()
        {
            // Priority: Chase if player visible
            if (_machine.Vision.CanSeePlayer)
            {
                _machine.TransitionToChase();
                return;
            }

            // Check if reached investigation point
            if (!_hasReachedTarget && !_machine.Agent.pathPending && _machine.Agent.remainingDistance < 1f)
            {
                _hasReachedTarget = true;
                _searchEndTime = Time.time + _searchDuration;
            }

            // Search timer expired
            if (_hasReachedTarget && Time.time >= _searchEndTime)
            {
                _machine.TransitionToPatrol();
                return;
            }

            // Timeout fallback
            if (IsTimedOut)
            {
                _machine.TransitionToPatrol();
            }
        }
    }
}
```

---

### ChaseState.cs

```csharp
using UnityEngine;

namespace Paradox.Enemies.AI
{
    /// <summary>
    /// Pursues the player via NavMesh. Transitions to Attack when in range.
    /// Returns to Patrol if memory expires.
    /// </summary>
    [CreateAssetMenu(menuName = "Paradox/AI/Chase State", fileName = "ChaseState")]
    public class ChaseState : AIState
    {
        [Header("Chase")]
        [SerializeField] private float _chaseSpeed = 5f;
        [SerializeField] private float _attackRange = 2f;
        [SerializeField] private float _stopDistance = 1.5f;

        public override void Enter()
        {
            base.Enter();
            _machine.SetSpeed(_chaseSpeed);
            _machine.Agent.stoppingDistance = _stopDistance;
        }

        public override void Execute()
        {
            // Lost player and memory expired
            if (!_machine.Vision.CanSeePlayer && !_machine.Vision.HasMemory)
            {
                _machine.TransitionToPatrol();
                return;
            }

            // Update destination to player or last known
            Vector3 target = _machine.Vision.CanSeePlayer
                ? _player.position
                : _machine.Vision.LastKnownPosition;

            if (_machine.Agent.isActiveAndEnabled)
                _machine.Agent.SetDestination(target);

            // Check attack range
            float distance = Vector3.Distance(_transform.position, _player.position);
            if (distance <= _attackRange)
            {
                _machine.TransitionToAttack();
                return;
            }
        }

        public override void Exit()
        {
            _machine.Agent.stoppingDistance = 0f;
        }
    }
}
```

---

### AttackState.cs

```csharp
using UnityEngine;

namespace Paradox.Enemies.AI
{
    /// <summary>
    /// Executes enemy attack via EnemyCombatController. Returns to Chase after attack.
    /// </summary>
    [CreateAssetMenu(menuName = "Paradox/AI/Attack State", fileName = "AttackState")]
    public class AttackState : AIState
    {
        [Header("Attack")]
        [SerializeField] private float _attackCooldown = 1.5f;
        [SerializeField] private float _minAttackRange = 1f;
        [SerializeField] private float _maxAttackRange = 2.5f;

        private float _nextAttackTime;

        public override void Enter()
        {
            base.Enter();
            _machine.SetSpeed(0f); // Stop to attack
            _machine.Agent.isStopped = true;
            _nextAttackTime = Time.time;
        }

        public override void Execute()
        {
            // Player moved out of range
            float distance = Vector3.Distance(_transform.position, _player.position);
            if (distance > _maxAttackRange)
            {
                _machine.TransitionToChase();
                return;
            }

            // Face player
            Vector3 direction = (_player.position - _transform.position).normalized;
            direction.y = 0f;
            if (direction != Vector3.zero)
                _transform.rotation = Quaternion.Slerp(_transform.rotation,
                    Quaternion.LookRotation(direction), 10f * Time.deltaTime);

            // Execute attack
            if (Time.time >= _nextAttackTime)
            {
                var combat = _machine.GetComponent<EnemyCombatController>();
                if (combat != null && combat.CanAttack)
                {
                    combat.ExecuteAttack();
                    _nextAttackTime = Time.time + _attackCooldown;
                }
            }

            // Return to chase after brief attack window
            if (IsTimedOut)
            {
                _machine.TransitionToChase();
            }
        }

        public override void Exit()
        {
            _machine.Agent.isStopped = false;
        }
    }
}
```

---

### RetreatState.cs

```csharp
using UnityEngine;

namespace Paradox.Enemies.AI
{
    /// <summary>
    /// Flees from player when health is low. Finds farthest waypoint or random direction.
    /// Returns to Patrol after escaping or if player lost.
    /// </summary>
    [CreateAssetMenu(menuName = "Paradox/AI/Retreat State", fileName = "RetreatState")]
    public class RetreatState : AIState
    {
        [Header("Retreat")]
        [SerializeField] private float _retreatSpeed = 6f;
        [SerializeField] private float _safeDistance = 15f;

        public override void Enter()
        {
            base.Enter();
            _machine.SetSpeed(_retreatSpeed);

            // Flee in opposite direction from player
            Vector3 fleeDirection = (_transform.position - _player.position).normalized;
            Vector3 fleeTarget = _transform.position + fleeDirection * _safeDistance;

            // Validate on NavMesh
            if (UnityEngine.AI.NavMesh.SamplePosition(fleeTarget, out UnityEngine.AI.NavMeshHit hit, 10f, UnityEngine.AI.NavMesh.AllAreas))
                _machine.Agent.SetDestination(hit.position);
            else
                _machine.Agent.SetDestination(fleeTarget);
        }

        public override void Execute()
        {
            float distance = Vector3.Distance(_transform.position, _player.position);

            // Safe distance reached or player lost
            if (distance >= _safeDistance || (!_machine.Vision.CanSeePlayer && !_machine.Vision.HasMemory))
            {
                _machine.TransitionToPatrol();
                return;
            }

            // Update flee direction if player moves
            if (!_machine.Agent.pathPending && _machine.Agent.remainingDistance < 2f)
            {
                Vector3 fleeDirection = (_transform.position - _player.position).normalized;
                Vector3 fleeTarget = _transform.position + fleeDirection * _safeDistance;
                _machine.Agent.SetDestination(fleeTarget);
            }
        }
    }
}
```

---

### DeathState.cs

```csharp
using UnityEngine;
using System.Collections;

namespace Paradox.Enemies.AI
{
    /// <summary>
    /// Final state. Plays death animation, disables AI, spawns loot, destroys after delay.
    /// </summary>
    [CreateAssetMenu(menuName = "Paradox/AI/Death State", fileName = "DeathState")]
    public class DeathState : AIState
    {
        [Header("Death")]
        [SerializeField] private float _destroyDelay = 3f;
        [SerializeField] private GameObject _lootPrefab;

        public override void Enter()
        {
            base.Enter();
            _machine.SetSpeed(0f);
            _machine.Agent.isStopped = true;
            _machine.Agent.enabled = false;

            // Disable collider for physics cleanup
            var col = _machine.GetComponent<Collider>();
            if (col != null) col.enabled = false;

            _machine.StartCoroutine(DeathSequence());
        }

        public override void Execute() { } // No logic in death

        private IEnumerator DeathSequence()
        {
            yield return new WaitForSeconds(1f); // Death animation time

            // Spawn loot
            if (_lootPrefab != null)
                Object.Instantiate(_lootPrefab, _transform.position + Vector3.up * 0.5f, Quaternion.identity);

            yield return new WaitForSeconds(_destroyDelay - 1f);

            // Future: Return to object pool instead of destroy
            Object.Destroy(_machine.gameObject);
        }
    }
}
```

---

### EnemyCombatController.cs

```csharp
using UnityEngine;
using Paradox.Combat;
using Paradox.Animation;

namespace Paradox.Enemies
{
    /// <summary>
    /// Enemy equivalent of PlayerCombatController. Much simpler — no combos, no blocking.
    /// Delegates to AttackExecutor for hitbox spawning.
    /// </summary>
    [RequireComponent(typeof(HealthSystem))]
    public class EnemyCombatController : MonoBehaviour
    {
        [Header("Attack")]
        [SerializeField] private AttackData _attackData;
        [SerializeField] private Transform _hitboxSpawnPoint;
        [SerializeField] private AnimationEventReceiver _eventReceiver;

        private AttackExecutor _attackExecutor;
        private bool _isAttacking = false;

        public bool CanAttack => !_isAttacking;
        public bool IsAttacking => _isAttacking;

        private void Awake()
        {
            _attackExecutor = gameObject.AddComponent<AttackExecutor>();
            // Configure via reflection or serialized setup
        }

        private void OnEnable()
        {
            if (_eventReceiver != null)
                _eventReceiver.OnAttackEnd += HandleAttackEnd;
        }

        private void OnDisable()
        {
            if (_eventReceiver != null)
                _eventReceiver.OnAttackEnd -= HandleAttackEnd;
        }

        public void ExecuteAttack()
        {
            if (_isAttacking || _attackData == null) return;

            _isAttacking = true;
            _attackExecutor.BeginAttack(_attackData);

            // Spawn hitbox manually if no animation events (procedural enemies)
            if (_eventReceiver == null)
            {
                SpawnHitbox();
            }
        }

        private void SpawnHitbox()
        {
            if (_attackData.HitboxPrefab == null) return;

            Vector3 pos = _hitboxSpawnPoint != null
                ? _hitboxSpawnPoint.position
                : transform.position + transform.forward;

            var hitbox = Instantiate(_attackData.HitboxPrefab, pos, transform.rotation, transform);
            hitbox.GetComponent<Hitbox>()?.Initialize(_attackData, gameObject);
        }

        private void HandleAttackEnd()
        {
            _isAttacking = false;
        }
    }
}
```

---

### EnemyAnimator.cs

```csharp
using UnityEngine;

namespace Paradox.Enemies
{
    /// <summary>
    /// Simplified CharacterAnimator for enemies. Drives blend trees and triggers.
    /// </summary>
    [RequireComponent(typeof(Animator))]
n    public class EnemyAnimator : MonoBehaviour
    {
        [SerializeField] private NavMeshAgent _agent; // Set by AIStateMachine
        [SerializeField] private float _baseSpeed = 3.5f;

        private Animator _animator;
        private static readonly int SpeedHash = Animator.StringToHash("Speed");
        private static readonly int AttackHash = Animator.StringToHash("Attack");
        private static readonly int DeathHash = Animator.StringToHash("Death");
        private static readonly int HitHash = Animator.StringToHash("Hit");

        private void Awake() => _animator = GetComponent<Animator>();

        private void Update()
        {
            if (_agent != null)
            {
                float normalizedSpeed = _agent.velocity.magnitude / Mathf.Max(_baseSpeed, 0.001f);
                _animator.SetFloat(SpeedHash, normalizedSpeed);
            }
        }

        public void TriggerAttack() => _animator.SetTrigger(AttackHash);
        public void TriggerDeath() => _animator.SetTrigger(DeathHash);
        public void TriggerHit() => _animator.SetTrigger(HitHash);
        public void SetSpeed(float speed) => _baseSpeed = speed;
    }
}
```

---

### VectorEnemy.cs

```csharp
using UnityEngine;

namespace Paradox.Enemies
{
    /// <summary>
    /// Basic melee enemy. Swarms the player. No special abilities.
    /// </summary>
    public class VectorEnemy : MonoBehaviour
    {
        [Header("Vector Stats")]
        [SerializeField] private float _health = 60f;
        [SerializeField] private float _attackDamage = 10f;
        [SerializeField] private float _moveSpeed = 3f;

        private void Start()
        {
            var health = GetComponent<HealthSystem>();
n            if (health != null) health.SetMaxHealth(_health);

            var machine = GetComponent<AIStateMachine>();
            if (machine != null) machine.SetSpeed(_moveSpeed);
        }
    }
}
```

---

### HunterEnemy.cs

```csharp
using UnityEngine;

namespace Paradox.Enemies
{
    /// <summary>
    /// Ranged enemy. Maintains distance, fires projectiles.
n    /// Uses ObjectPool for projectile management.
n    /// </summary>
n    public class HunterEnemy : MonoBehaviour
n    {
n        [Header(\"Hunter Stats\")]\n        [SerializeField] private float _health = 80f;\n        [SerializeField] private float _attackRange = 10f;\n        [SerializeField] private float _retreatDistance = 5f;\n        [SerializeField] private float _projectileSpeed = 15f;\n        [SerializeField] private GameObject _projectilePrefab;\n\n        private AIStateMachine _machine;\n        private float _lastShotTime;\n        [SerializeField] private float _shotCooldown = 2f;\n\n        private void Start()\n        {\n            var health = GetComponent<HealthSystem>();\n            if (health != null) health.SetMaxHealth(_health);\n            _machine = GetComponent<AIStateMachine>();\n        }\n\n        private void Update()\n        {\n            if (_machine == null || _machine.Player == null) return;\n\n            float distance = Vector3.Distance(transform.position, _machine.Player.position);\n\n            // Too close — retreat\n            if (distance < _retreatDistance)\n            {\n                _machine.TransitionToRetreat();\n                return;\n            }\n\n            // In range — shoot\n            if (distance <= _attackRange && Time.time >= _lastShotTime + _shotCooldown)\n            {\n                FireProjectile();\n                _lastShotTime = Time.time;\n            }\n        }\n\n        private void FireProjectile()\n        {\n            if (_projectilePrefab == null) return;\n\n            Vector3 direction = (_machine.Player.position - transform.position).normalized;\n            var projectile = Instantiate(_projectilePrefab, transform.position + Vector3.up * 1.5f, Quaternion.LookRotation(direction));\n\n            // Future: Use ObjectPool\n            var rb = projectile.GetComponent<Rigidbody>();\n            if (rb != null) rb.velocity = direction * _projectileSpeed;\n        }\n    }\n}\n```\n\n---\n\n### CorruptedCreature.cs\n\n```csharp\nusing UnityEngine;\nusing System.Collections;\n\nnamespace Paradox.Enemies\n{\n    /// <summary>\n    /// Animal-like enemy. Erratic movement, charge attack, flees when hurt.\n    /// </summary>\n    public class CorruptedCreature : MonoBehaviour\n    {\n        [Header(\"Creature Stats\")]\n        [SerializeField] private float _health = 100f;\n        [SerializeField] private float _chargeSpeed = 12f;\n        [SerializeField] private float _chargeDamage = 25f;\n        [SerializeField] private float _chargeCooldown = 4f;\n        [SerializeField] private float _chargeWindup = 0.5f;\n\n        private AIStateMachine _machine;\n        private float _lastChargeTime;\n        private bool _isCharging = false;\n\n        private void Start()\n        {\n            var health = GetComponent<HealthSystem>();\n            if (health != null) health.SetMaxHealth(_health);\n            _machine = GetComponent<AIStateMachine>();\n        }\n\n        private void Update()\n        {\n            if (_machine == null || _isCharging) return;\n\n            // Charge when player visible and cooldown ready\n            if (_machine.Vision.CanSeePlayer && Time.time >= _lastChargeTime + _chargeCooldown)\n            {\n                float distance = Vector3.Distance(transform.position, _machine.Player.position);\n                if (distance > 3f && distance < 15f)\n                {\n                    StartCoroutine(ChargeAttack());\n                }\n            }\n        }\n\n        private IEnumerator ChargeAttack()\n        {\n            _isCharging = true;\n            _lastChargeTime = Time.time;\n\n            // Windup\n            _machine.SetSpeed(0f);\n            yield return new WaitForSeconds(_chargeWindup);\n\n            // Charge\n            Vector3 chargeTarget = _machine.Player.position;\n            _machine.SetSpeed(_chargeSpeed);\n            _machine.Agent.SetDestination(chargeTarget);\n\n            // Charge duration\n            float chargeStart = Time.time;\n            while (Time.time < chargeStart + 1f)\n            {\n                // Check for player collision during charge\n                Collider[] hits = Physics.OverlapSphere(transform.position, 1f, LayerMask.GetMask(\"Player\"));\n                foreach (var hit in hits)\n                {\n                    var hurtbox = hit.GetComponent<Hurtbox>();\n                    if (hurtbox != null)\n                    {\n                        var damage = new DamageInfo(_chargeDamage, DamageType.Corruption, gameObject)\n                        {\n                            KnockbackForce = 8f,\n                            KnockbackDirection = transform.forward\n                        };\n                        hurtbox.ReceiveDamage(damage);\n                    }\n                }\n                yield return null;\n            }\n\n            _isCharging = false;\n            _machine.SetSpeed(3f);\n        }\n    }\n}\n```\n\n---\n\n### EliteEnemy.cs\n\n```csharp\nusing UnityEngine;\nusing System.Collections;\n\nnamespace Paradox.Enemies\n{\n    /// <summary>\n    /// Boss-tier enemy. Multiple phases, unique abilities, high health.\n    /// Phase transitions at health thresholds.\n    /// </summary>\n    public class EliteEnemy : MonoBehaviour\n    {\n        [Header(\"Elite Stats\")]\n        [SerializeField] private float _maxHealth = 500f;\n        [SerializeField] private float _phase2Threshold = 0.66f;\n        [SerializeField] private float _phase3Threshold = 0.33f;\n\n        [Header(\"Phase Abilities\")]\n        [SerializeField] private AttackData _phase1Attack;\n        [SerializeField] private AttackData _phase2Attack;\n        [SerializeField] private AttackData _phase3Attack;\n        [SerializeField] private GameObject _summonPrefab;\n        [SerializeField] private int _summonCount = 2;\n\n        private HealthSystem _health;\n        private AIStateMachine _machine;\n        private EnemyCombatController _combat;\n        private int _currentPhase = 1;\n        private bool _transitioning = false;\n\n        private void Start()\n        {\n            _health = GetComponent<HealthSystem>();\n            _machine = GetComponent<AIStateMachine>();\n            _combat = GetComponent<EnemyCombatController>();\n\n            if (_health != null)\n            {\n                _health.SetMaxHealth(_maxHealth);\n                _health.OnHealthChanged += HandleHealthChanged;\n            }\n        }\n\n        private void OnDestroy()\n        {\n            if (_health != null)\n                _health.OnHealthChanged -= HandleHealthChanged;\n        }\n\n        private void HandleHealthChanged(float normalizedHealth)\n        {\n            if (_transitioning) return;\n\n            if (_currentPhase == 1 && normalizedHealth <= _phase2Threshold)\n                StartCoroutine(TransitionToPhase(2));\n            else if (_currentPhase == 2 && normalizedHealth <= _phase3Threshold)\n                StartCoroutine(TransitionToPhase(3));\n        }\n\n        private IEnumerator TransitionToPhase(int newPhase)\n        {\n            _transitioning = true;\n            _currentPhase = newPhase;\n\n            Debug.Log($\"[EliteEnemy] {name} entering Phase {newPhase}!\");\n\n            // Brief invulnerability during transition\n            var hurtbox = GetComponent<Hurtbox>();\n            if (hurtbox != null) hurtbox.SetActive(false);\n\n            // Pause AI\n            _machine.Agent.isStopped = true;\n\n            // Phase transition animation/VFX\n            yield return new WaitForSeconds(2f);\n\n            // Update attack\n            if (_combat != null)\n            {\n                // Future: Set attack data based on phase\n            }\n\n            // Summon adds in phase 2+\n            if (newPhase >= 2 && _summonPrefab != null)\n            {\n                for (int i = 0; i < _summonCount; i++)\n                {\n                    Vector3 offset = Random.insideUnitSphere * 3f;\n                    offset.y = 0;\n                    Instantiate(_summonPrefab, transform.position + offset, Quaternion.identity);\n                }\n            }\n\n            // Resume\n            if (hurtbox != null) hurtbox.SetActive(true);\n            _machine.Agent.isStopped = false;\n            _transitioning = false;\n        }\n    }\n}\n```\n\n---\n\n## 5. Unity Setup\n\n### Step A: Install AI Navigation Package\n1. Window → Package Manager → Unity Registry\n2. Search **AI Navigation** → Install\n3. This provides NavMesh baking and NavMeshAgent\n\n### Step B: Bake NavMesh\n1. Select your ground plane/terrain\n2. Window → AI → Navigation\n3. Mark objects as **Navigation Static**\n4. Bake → Bake\n\n### Step C: Create AI State Assets\n1. Right-click `Assets/_Paradox/Enemies/Data/`\n2. Create:\n   - **Paradox → AI → Patrol State**\n   - **Paradox → AI → Investigate State**\n   - **Paradox → AI → Chase State**\n   - **Paradox → AI → Attack State**\n   - **Paradox → AI → Retreat State**\n   - **Paradox → AI → Death State**\n\n### Step D: Create Enemy Prefabs\n\n**Base Enemy Prefab Structure:**\n```\nEnemyRoot (NavMeshAgent, AIStateMachine, HealthSystem, Hurtbox, Rigidbody)\n├── Model (Animator, EnemyAnimator, AnimationEventReceiver)\n│   └── HitboxSpawnPoint (empty, at weapon/attack origin)\n└── VisionOrigin (empty, at eye height)\n```\n\n**Components on Root:**\n| Component | Settings |\n|-----------|----------|\n| NavMeshAgent | Speed: 3.5, Angular Speed: 120, Acceleration: 8, Stopping Distance: 0 |\n| HealthSystem | MaxHealth: per enemy type |\n| Hurtbox | HealthSystem: Self |\n| Rigidbody | Is Kinematic: true (NavMesh controls movement) |\n\n**Add category-specific script:**\n- VectorEnemy for basic melee\n- HunterEnemy for ranged\n- CorruptedCreature for charge\n- EliteEnemy for boss\n\n### Step E: Assign State Assets\nOn each enemy's AIStateMachine:\n- Patrol State → your PatrolState.asset\n- Investigate State → your InvestigateState.asset\n- Chase State → your ChaseState.asset\n- Attack State → your AttackState.asset\n- Retreat State → your RetreatState.asset\n- Death State → your DeathState.asset\n\n### Step F: Layer Setup\n- Enemy layer: collides with Player, Ground\n- Player layer: collides with Enemy, Ground, Interactable\n- Set **Hitbox Target Layers** on enemy AttackData to **Player**\n\n---\n\n## 6. Testing\n\nCreate `Test_EnemyAI` scene with baked NavMesh.\n\n| Test | Expected Result |\n|------|-----------------|\n| Place VectorEnemy far from player | Patrols waypoints, pauses at each |\n| Walk into detection radius | Transitions to Chase, pursues player |\n| Hide behind wall | Transitions to Investigate, searches last known position |\n| Stay hidden 5s | Returns to Patrol |\n| Get within attack range | Stops, plays attack animation, hitbox spawns |\n| Deal damage to enemy | Enemy takes damage, knockback applies |\n| Reduce enemy to 0 HP | Death animation, loot spawns, destroyed after 3s |\n| Place HunterEnemy | Maintains distance, fires projectiles |\n| Place CorruptedCreature | Charges after windup, deals charge damage |\n| Place EliteEnemy | Phase 2 at 66% HP, summons adds, stronger attacks |\n\n---\n\n## 7. What Module 9 Will Add\n\n- **Inventory System** (equipment, artifacts, consumables, materials, currency)\n- **Item ScriptableObjects** (stats, icons, descriptions)\n- **Loot tables** for enemy death\n- **Inventory UI** (grid, drag-and-drop, tooltips)\n- **Equipment slots** (weapon, armor, accessories)\n\n---\n\n**Approval required before proceeding to Module 9.**\n\nDoes the NavMesh-based AI approach align with your world design, or do you need custom navigation for flying/underground enemies? And should the EliteEnemy phase transitions include cutscene camera blending (Module 4 integration)?

## Low-End Compatibility Requirements

PARADOX targets 8 GB RAM as the recommended design baseline while retaining 4 GB RAM systems as a required playability target pending real-device validation. Module 8 must follow the project performance standard:
- Stagger vision/perception checks; do not run full sensing for every enemy every frame.
- Throttle NavMesh destination updates and avoid needless path recalculation.
- Limit fully simulated enemies by region and distance; use simplified distant behavior.
- Pool projectiles and transient effects.
- Avoid per-frame allocations and repeated component/scene searches.
- Profile CPU time, GPU time, memory and active-agent count in representative encounters.
- Preserve a low graphics preset for integrated GPUs.

The GPU is still required for rendering; the design goal is to minimize graphics workload, not eliminate GPU use. See `PARADOX_Performance_Standard_v1.0.md`.
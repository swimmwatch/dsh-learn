# Design pattern catalog

Use this catalog to name a candidate, not to justify adding a layer. Start with the concrete change that is hard today. Prefer a direct function or composition, native DSH facilities, or an [existing shared mechanism](../ARCHITECTURE.md#shared-mechanisms) when it solves the same problem with fewer moving parts.

## Gang of Four patterns

Gamma, Helm, Johnson and Vlissides catalogued 23 patterns in [Design Patterns: Elements of Reusable Object-Oriented Software][gof]. The [publisher's indexed contents][contents] establish the groups; [Refactoring.Guru's catalog][guru] is a secondary guide to 22 of them and does not include Interpreter. The full book was not consulted.

### Creational

| Pattern | Intent | Use when | Avoid when | Trade-off | Public source |
| --- | --- | --- | --- | --- | --- |
| Abstract Factory | Create a matching family of products behind one interface. | Several products must vary together. | Only one product varies; inject a creation function. | Keeps families consistent; adding a product kind changes every factory. | [Refactoring.Guru][abstract-factory] |
| Builder | Separate staged assembly from the representation being built. | Assembly has meaningful stages or produces different representations. | A constructor or options object already makes valid creation clear. | Isolates assembly rules; adds intermediate state and a final validation step. | [Refactoring.Guru][builder] |
| Factory Method | Let a subclass choose the concrete product at a creation step. | An existing base workflow owns the steps but must vary what it creates. | An injected factory function would do the same without an inheritance hierarchy. | Keeps creation out of the workflow; couples variation to the subclass contract. | [Refactoring.Guru][factory-method] |
| Prototype | Create an object by copying a configured exemplar. | Configuration is expensive to recreate and copy semantics are clear. | The object owns resources or mutable references that cannot safely be copied. | Reuses setup; each clone policy must distinguish shared from independent state. | [Refactoring.Guru][prototype] |
| Singleton | Enforce one instance and provide a global access point. | A true, process-wide identity and global access are both required. | Ownership belongs to a mount, profile, window or test; inject the scoped instance. | Gives one access point; hides dependencies and makes lifetime and isolation harder. | [Refactoring.Guru][singleton] |

### Structural

| Pattern | Intent | Use when | Avoid when | Trade-off | Public source |
| --- | --- | --- | --- | --- | --- |
| Adapter | Translate an existing interface to the one a caller expects. | An external or retained component cannot match the caller's contract directly. | Both sides already agree or changing the owned interface removes the mismatch. | Contains translation; error and lifetime semantics still need explicit mapping. | [Refactoring.Guru][adapter] |
| Bridge | Let an abstraction and its implementation vary independently. | Two independent axes would otherwise require a subclass for each combination. | One axis is fixed or a single strategy function covers the variation. | Avoids a cross-product of variants; callers must understand the pairing. | [Refactoring.Guru][bridge] |
| Composite | Let a common operation work on a leaf or a group in a tree. | The same operation applies meaningfully at every level. | Leaf and group operations have fundamentally different rules. | Makes recursive use uniform; the common interface can hide valid differences. | [Refactoring.Guru][composite] |
| Decorator | Add responsibilities by wrapping something with the same interface. | Several optional behaviours must combine independently. | A direct call suffices or the ordering must be fixed in one place. | Composes without subclasses; wrapper order and identity can be hard to trace. | [Refactoring.Guru][decorator] |
| Facade | Offer a narrow entry point for common subsystem operations. | Callers should not coordinate several subsystem parts themselves. | A wrapper would only rename calls or obscure controls callers genuinely need. | Reduces coupling; the facade can become a catch-all if its scope grows. | [Refactoring.Guru][facade] |
| Flyweight | Share immutable intrinsic state across many objects and keep varying state outside. | Measured memory cost comes from repeated, identical data. | Objects are few, or supposedly shared fields can mutate independently. | Saves memory; adds lookup work and explicit per-use context. | [Refactoring.Guru][flyweight] |
| Proxy | Stand in for a target behind the same interface and control access to it. | Lazy loading, access checks or remote indirection belong at that boundary. | The caller must see a materially different contract, such as a failure-prone remote request. | Centralizes access rules; can disguise latency, failures or lifetime. | [Refactoring.Guru][proxy] |

### Behavioural

| Pattern | Intent | Use when | Avoid when | Trade-off | Public source |
| --- | --- | --- | --- | --- | --- |
| Chain of Responsibility | Pass a request through candidates until one handles it or the chain ends. | Eligible independent handlers and their priority can vary. | The recipient is known or every step must run as an ordered workflow. | Decouples sender and receiver; order and unhandled cases need explicit reasoning. | [Refactoring.Guru][chain] |
| Command | Represent an invocation as a value separate from the caller. | It must be queued, recorded or given a defined undo operation. | The work is a direct call with no independent lifetime. | Lets invocation move in time or between callers; replay or undo is separate behaviour to implement. | [Refactoring.Guru][command] |
| Interpreter | Represent the rules of a small language and evaluate expressions built from them. | A compact, composable grammar must be evaluated against different contexts. | A lookup or predicate suffices, or the grammar calls for dedicated parsing tools. | Keeps each rule local; node types, diagnostics and evaluation cost grow with the grammar. | [UAH course notes][interpreter]; [GoF preview index][gof-preview] |
| Iterator | Traverse a collection without exposing its representation. | Clients need interchangeable or lazy traversal over a structure. | Native iteration already exposes the needed order and lifetime. | Decouples traversal; mutation during iteration and cleanup still need a contract. | [Refactoring.Guru][iterator] |
| Mediator | Put interaction rules between peers in one coordinator. | Many peers otherwise know one another's workflow details. | A pair of collaborators can communicate directly. | Removes peer-to-peer coupling; the coordinator can accumulate unrelated rules. | [Refactoring.Guru][mediator] |
| Memento | Capture and later restore state without exposing the owner's internals. | Local undo or snapshots need a stable boundary around private state. | The proposed restore cannot undo external side effects. | Keeps the state representation private; snapshots cost space and require lifetime rules. | [Refactoring.Guru][memento] |
| Observer | Notify subscribers of changes without naming them in the subject. | A changing set of local recipients needs notification. | One explicit call is enough or consumers require durable delivery. | Decouples recipients; ordering, unsubscription and failure isolation become responsibilities. | [Refactoring.Guru][observer] |
| State | Delegate behaviour to the current lifecycle state. | Several operations change together with explicit transitions. | A small discriminated union and a few branches already make the rules clear. | Localizes state-specific rules; too many state objects can obscure the transition graph. | [Refactoring.Guru][state] |
| Strategy | Substitute one implementation of a policy or algorithm for another. | Real variants share the same inputs and result contract. | One implementation or a direct conditional is simpler. | Keeps policy variants local; the selection rule and shared semantics still need an owner. | [Refactoring.Guru][strategy] |
| Template Method | Fix step order in a base method while subclasses supply selected steps. | An existing hierarchy needs to preserve an invariant workflow across variants. | Ordinary function parameters can vary the steps without inheritance. | Shares the skeleton; subclasses depend on its ordering and extension points. | [Refactoring.Guru][template-method] |
| Visitor | Add operations over a structure whose element types are comparatively stable. | New cross-type operations arrive more often than new element types. | Element types change often, or a small union and switch suffice. | Groups each operation in one place; each new element kind affects existing visitors. | [Refactoring.Guru][visitor] |

## Architecture and mechanisms

These solve different problems from the 23 object-design patterns. Use the [owner map](../ARCHITECTURE.md#folder-map-and-imports) for placement rather than adding a second implementation by analogy.

| Entry | Intent | Use when | Avoid when | Trade-off | Public source |
| --- | --- | --- | --- | --- | --- |
| Ports and adapters | Keep the workflow unaware of technologies used to drive it or serve its I/O. | A workflow crosses an actual transport, storage or other external boundary. | A pure helper needs no technology to begin with. | Isolates external change and allows substitution; each port needs a precise, maintained contract. | [Cockburn's original article](https://alistair.cockburn.us/hexagonal-architecture) |
| Dependency injection | Pass a collaborator in from composition rather than constructing or looking it up in the workflow. | The caller owns selection or lifecycle, or the collaborator is a real I/O seam. | An ordinary value or pure helper is enough; do not inject every function. | Makes wiring explicit and substitution easy; too many dependencies obscure the workflow. | [Fowler on dependency injection](https://martinfowler.com/articles/injection.html) |
| Service Layer | Offer application operations and coordinate their rules and effects. | The same use case must behave consistently across adapters. | A new service would only forward a call with no workflow to own. | Gives the workflow one owner; a broad service can mix unrelated operations. | [Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html) |
| Repository | Present domain-oriented access to stored objects while keeping storage mapping behind the port. | The workflow needs a typed read or write without knowing tables or records. | A generic create/read/update/delete interface would expose storage details or invent operations. | Keeps mapping and stored-record validation out of the workflow; typed outcomes still need a clear contract. | [Repository](https://martinfowler.com/eaaCatalog/repository.html) |
| Transaction management vs Unit of Work | A transaction boundary coordinates commit or rollback for resources it actually controls; a Unit of Work also tracks affected objects and coordinates writing their changes. | Several changes must commit together and the resource supports it; track a Unit of Work only when scattered object edits need coordination. | One explicit write suffices, or the proposed rollback would extend to independent writes, files or notifications. | Atomicity can require holding resources; change tracking adds deferred writes and concurrency rules. A transaction scope alone does not track objects. | [Unit of Work](https://martinfowler.com/eaaCatalog/unitOfWork.html) |
| Event streams | Send a sequence of change notifications or facts to interested consumers. | Independent consumers need updates over time. | One caller needs a result, or a hint is being asked to act as an audit log. | Decouples consumers; lifecycle, ordering, replay and delivery guarantees must be explicit. | [Kafka delivery terminology](https://kafka.apache.org/20/design/design/#message-delivery-semantics), for contrast only |
| React custom hooks | Reuse React-facing logic, such as adapting an existing state owner's subscription. | Several views need the same integration with React. | The work is a pure calculation, or the hook would create competing owners of shared requests and state. | Removes component duplication; callers still need the same state owner if they are to share values. | [React's custom-hooks guide](https://react.dev/learn/reusing-logic-with-custom-hooks) |

## Illustrative TypeScript

The exhibits and values below are invented. The interfaces are explanatory, not Learn APIs or implementation proposals.

### Host: inject a narrow repository port

The service owns the fallback for an absent exhibit. A repository adapter owns persistence and mapping; Host composition supplies it. With one stateless operation, a parameter is enough. An unreadable store must not be reported as a missing exhibit; this example leaves read errors to propagate.

```ts
type ExhibitLabels = {
  findLabel(id: string): Promise<string | undefined>
}

async function displayLabel(labels: ExhibitLabels, id: string): Promise<string> {
  const label = await labels.findLabel(id)
  return label ?? 'Exhibit not found'
}

const sampleLabels = new Map([['demo-01', 'Copper seed']])
const sampleRepository: ExhibitLabels = {
  findLabel: async (id) => sampleLabels.get(id),
}
const sampleLabel = await displayLabel(sampleRepository, 'demo-01')
```

### Host: confirm the deciding record, then invalidate

In Learn, a [native write scope](../ARCHITECTURE.md#native-write-scopes) can prepare one supported deciding-record write, not expose an arbitrary database transaction. A separately acknowledged preservation write is not rolled back. In ordered course publication the deciding record comes last; the [publication and recovery decision](../adr/0001-course-storage-and-recovery.md#публикация-и-восстановление) places cross-record and file recovery with their existing owners.

In this sketch `writeScope` can stop before dispatch on cancellation; after dispatch it waits for the native outcome. `confirmed` requires native acknowledgement. Unknown is neither success nor rollback: stop and reread authoritative state after reopening rather than retrying or cleaning up blindly. A write scope does not release a course queue that encloses it. For a queued course operation, the queue returns after releasing that operation; the feature publishes invalidation only after that return and confirmation, not inside the queue callback after the write.

```ts
type ExhibitWrite = Readonly<{ courseId: string; id: string; label: string }>
type WriteOutcome = 'confirmed' | 'not-written' | 'unknown'
type ExhibitWriteScope = {
  within(prepare: () => ExhibitWrite, signal?: AbortSignal): Promise<WriteOutcome>
}
type ExhibitCourseQueue = {
  withinCourse(
    courseId: string,
    run: (active: AbortSignal) => Promise<WriteOutcome>,
    signal?: AbortSignal,
  ): Promise<WriteOutcome | undefined>
}

async function publishSampleExhibit(
  request: Readonly<{ courseId: string; signal?: AbortSignal }>,
  queue: ExhibitCourseQueue,
  writeScope: ExhibitWriteScope,
  invalidate: (topic: 'exhibit-list') => void | Promise<void>,
): Promise<WriteOutcome> {
  const { courseId, signal } = request
  const outcome = await queue.withinCourse(
    courseId,
    (active) => writeScope.within(() => ({ courseId, id: 'demo-01', label: 'Copper seed' }), active),
    signal,
  )
  if (outcome !== 'confirmed') return outcome ?? 'not-written'

  try {
    await invalidate('exhibit-list')
  } catch {
    // Observer failure cannot undo the write; diagnostics are omitted here.
  }
  return outcome
}
```

Learn's notifications carry no learner content; they tell readers what to reread. The shared stream has bounded in-memory replay within a Host mount, not a durable event log, event sourcing or exactly-once delivery. After a restart a new epoch prevents resuming from the old cursor, so clients reread recovered state. A lost notification is not grounds to reenact the write.

### Client: subscribe to a window controller

Client composition provides one controller instance per window to both consumers, for example an exhibit badge and its panel. The controller owns requests and the shared snapshot (initially `{ pending: 0 }` here); composition starts and stops the window's native change stream. The client-only hook subscribes to the controller, not the transport, and never creates a local copy of shared state.

The controller provides stable, bound callbacks. Listening returns a cleanup for that listener, and the controller returns the same immutable snapshot until it changes. See [React's external-store reference](https://react.dev/reference/react/useSyncExternalStore).

```ts
import { useSyncExternalStore } from 'react'

type ExhibitWindowView = {
  listen: (onChange: () => void) => () => void
  read: () => Readonly<{ pending: number }>
}

function usePendingExhibits(controller: ExhibitWindowView): number {
  const exhibits = useSyncExternalStore(controller.listen, controller.read)
  return exhibits.pending
}
```

[gof]: https://books.google.ru/books/about/Design_Patterns.html?id=5iV5HgAACAAJ
[contents]: https://www.pearson.de/media/muster/toc/toc_9780321700742.pdf#page=4
[gof-preview]: https://books.google.ru/books/about/Design_Patterns.html?hl=en&id=6oHuKQe3TjQC
[guru]: https://refactoring.guru/design-patterns/catalog
[abstract-factory]: https://refactoring.guru/design-patterns/abstract-factory
[builder]: https://refactoring.guru/design-patterns/builder
[factory-method]: https://refactoring.guru/design-patterns/factory-method
[prototype]: https://refactoring.guru/design-patterns/prototype
[singleton]: https://refactoring.guru/design-patterns/singleton
[adapter]: https://refactoring.guru/design-patterns/adapter
[bridge]: https://refactoring.guru/design-patterns/bridge
[composite]: https://refactoring.guru/design-patterns/composite
[decorator]: https://refactoring.guru/design-patterns/decorator
[facade]: https://refactoring.guru/design-patterns/facade
[flyweight]: https://refactoring.guru/design-patterns/flyweight
[proxy]: https://refactoring.guru/design-patterns/proxy
[chain]: https://refactoring.guru/design-patterns/chain-of-responsibility
[command]: https://refactoring.guru/design-patterns/command
[interpreter]: https://www.cs.uah.edu/~rcoleman/CS307/DesignPatterns/DP19-Interpreter.html
[iterator]: https://refactoring.guru/design-patterns/iterator
[mediator]: https://refactoring.guru/design-patterns/mediator
[memento]: https://refactoring.guru/design-patterns/memento
[observer]: https://refactoring.guru/design-patterns/observer
[state]: https://refactoring.guru/design-patterns/state
[strategy]: https://refactoring.guru/design-patterns/strategy
[template-method]: https://refactoring.guru/design-patterns/template-method
[visitor]: https://refactoring.guru/design-patterns/visitor

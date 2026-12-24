/* =========================================================
   SHOWARMA TIME — LIVE FIREBASE KITCHEN SYNC MODULE
========================================================= */

window.SyncModule = (function () {
  const FIREBASE_DB_URL = 'https://shorma-time-default-rtdb.firebaseio.com';

  let db = null;

  function init() {
    if (db) return db;
    if (typeof firebase === 'undefined' || !FIREBASE_DB_URL) {
      return null;
    }
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp({ databaseURL: FIREBASE_DB_URL });
      }
      db = firebase.database();
      return db;
    } catch (e) {
      console.error('Firebase init error:', e);
      return null;
    }
  }

  function isReady() {
    return !!init();
  }

  // Counter se order Kitchen bhejna
  function pushOrder(order) {
    const database = init();
    if (!database) return Promise.resolve(false);

    const payload = {
      id: order.id,
      token: order.token,
      type: order.type,
      date: order.date,
      time: order.time,
      createdAt: Date.now(),
      items: order.items.map((it) => ({
        id: it.id,
        name: it.name,
        variant: it.variant || '',
        qty: it.qty,
        img: it.img || '',
        catId: it.catId || 'others',
        catName: it.catName || "Other's",
        ready: false
      }))
    };

    return database
      .ref('kitchen_orders/' + order.id)
      .set(payload)
      .then(() => true)
      .catch((err) => {
        console.error('Push order error:', err);
        return false;
      });
  }

  // Kitchen phones par live orders sunna
  function listenOrders(callback) {
    const database = init();
    if (!database) {
      callback([], false);
      return;
    }

    database.ref('kitchen_orders').on('value', (snapshot) => {
      const val = snapshot.val() || {};
      const list = Object.values(val).sort(
        (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
      );
      callback(list, true);
    });
  }

  // Cook dwara apne station ka item Ready mark karna
  function markStationReady(orderId, stationCatId) {
    const database = init();
    if (!database) return Promise.resolve();

    const ref = database.ref('kitchen_orders/' + orderId);

    if (stationCatId === 'all') {
      return ref.remove();
    }

    return ref.once('value').then((snap) => {
      const order = snap.val();
      if (!order || !order.items) return;

      const updatedItems = order.items.map((it) => {
        if (it.catId === stationCatId) {
          return Object.assign({}, it, { ready: true });
        }
        return it;
      });

      const allDone = updatedItems.every((it) => it.ready === true);
      if (allDone) {
        return ref.remove();
      }
      return ref.child('items').set(updatedItems);
    });
  }

  return {
    isReady,
    pushOrder,
    listenOrders,
    markStationReady
  };
})();

import { describe, expect, it } from "vitest";
import { armarTextoDeExpensas, armarTextoDeFin, armarTextoDeMora, armarTextoDeVencimiento } from "./textos";
import type { ContratoDelInquilino } from "./types";

const contrato = (cambios: Partial<ContratoDelInquilino> = {}): ContratoDelInquilino => ({
  id: 1,
  unidad: "Los Lapachos - Torre A - 101",
  estado: "VIGENTE",
  fecha_inicio: "2026-01-01",
  fecha_fin: "2027-12-31",
  rescindido: false,
  monto_alquiler: "3000000.0000",
  dia_vencimiento: 10,
  dias_gracia: 0,
  mora_pct_diario: "0.1000",
  expensas_a_cargo_de: "INQUILINO",
  ...cambios,
});

describe("armarTextoDeFin", () => {
  it("muestra la fecha de fin del contrato", () => {
    // Act
    // Armar el fin de un contrato sin rescisión que termina el 31/12/2027.
    const texto = armarTextoDeFin(contrato({ fecha_fin: "2027-12-31", rescindido: false }));

    // Assert
    // Verificar que es la fecha sola, en DD/MM/YYYY.
    expect(texto).toBe("31/12/2027");
  });

  it("aclara que el contrato rescindido termina por la rescision", () => {
    // Act
    // Armar el fin de un contrato rescindido el 30/09/2026.
    const texto = armarTextoDeFin(contrato({ fecha_fin: "2026-09-30", rescindido: true }));

    // Assert
    // Verificar que aclara la rescisión, para que no se lea como el fin que se firmó.
    expect(texto).toBe("30/09/2026 (por rescisión)");
  });
});

describe("armarTextoDeVencimiento", () => {
  it("muestra el dia de vencimiento sin dias de gracia", () => {
    // Act
    // Armar el vencimiento de un contrato que vence el día 10 sin gracia.
    const texto = armarTextoDeVencimiento(contrato({ dia_vencimiento: 10, dias_gracia: 0 }));

    // Assert
    // Verificar que no menciona una gracia que no tiene.
    expect(texto).toBe("Día 10 de cada mes");
  });

  it("suma los dias de gracia en singular y en plural", () => {
    // Act
    // Armar el vencimiento con 1 y con 3 días de gracia.
    const unDia = armarTextoDeVencimiento(contrato({ dia_vencimiento: 5, dias_gracia: 1 }));
    const tresDias = armarTextoDeVencimiento(contrato({ dia_vencimiento: 5, dias_gracia: 3 }));

    // Assert
    // Verificar que la gracia va entre paréntesis, con "día" o "días" según la cantidad.
    expect(unDia).toBe("Día 5 de cada mes (1 día de gracia)");
    expect(tresDias).toBe("Día 5 de cada mes (3 días de gracia)");
  });
});

describe("armarTextoDeMora", () => {
  it("muestra el porcentaje diario con coma decimal", () => {
    // Act
    // Armar la mora de un contrato al 0,1 % diario.
    const texto = armarTextoDeMora("0.1000");

    // Assert
    // Verificar que saca los ceros de más y usa coma, como se escribe en Paraguay.
    expect(texto).toBe("0,1 % diario");
  });

  it("dice sin mora si el porcentaje es cero", () => {
    // Act
    // Armar la mora de un contrato que no cobra recargo.
    const texto = armarTextoDeMora("0.0000");

    // Assert
    // Verificar que no muestra "0 % diario".
    expect(texto).toBe("Sin mora");
  });
});

describe("armarTextoDeExpensas", () => {
  it("dice a quien le tocan las expensas", () => {
    // Act
    // Armar el texto con las expensas a cargo del inquilino y a cargo del propietario.
    const delInquilino = armarTextoDeExpensas(contrato({ expensas_a_cargo_de: "INQUILINO" }));
    const delPropietario = armarTextoDeExpensas(contrato({ expensas_a_cargo_de: "PROPIETARIO" }));

    // Assert
    // Verificar que le habla al inquilino en cada caso.
    expect(delInquilino).toBe("A tu cargo");
    expect(delPropietario).toBe("A cargo del propietario");
  });
});
